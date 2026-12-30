# IAM Roles Anywhere: short-lived credentials for people and agents outside AWS.
# Fargate tasks do not need this; they use ECS task roles.

terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.70" }
  }
  # Create this bucket before the first init (see README.md).
  backend "s3" {
    bucket       = "openclaw-tfstate-564663679712"
    key          = "identity/terraform.tfstate"
    region       = "af-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = "af-south-1"
  default_tags {
    tags = { Project = "openclaw-platform", ManagedBy = "terraform" }
  }
}

variable "ca_cert_path" {
  description = "Public CA certificate (PEM) made by make-certs.sh. Never the CA private key."
  type        = string
}

resource "aws_rolesanywhere_trust_anchor" "this" {
  name    = "openclaw-operator-ca"
  enabled = true
  source {
    source_type = "CERTIFICATE_BUNDLE"
    source_data {
      x509_certificate_data = file(var.ca_cert_path)
    }
  }
}

# Each role can be assumed only with a certificate carrying its own common name.
data "aws_iam_policy_document" "trust" {
  for_each = toset(["readonly", "admin"])
  statement {
    actions = ["sts:AssumeRole", "sts:TagSession", "sts:SetSourceIdentity"]
    principals {
      type        = "Service"
      identifiers = ["rolesanywhere.amazonaws.com"]
    }
    condition {
      test     = "ArnEquals"
      variable = "aws:SourceArn"
      values   = [aws_rolesanywhere_trust_anchor.this.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:PrincipalTag/x509Subject/CN"
      values   = ["openclaw-${each.key}"]
    }
  }
}

resource "aws_iam_role" "operator" {
  for_each             = data.aws_iam_policy_document.trust
  name                 = "openclaw-operator-${each.key}"
  assume_role_policy   = each.value.json
  max_session_duration = 3600
}

# ViewOnlyAccess lists resources but does not read S3 objects, table items or secrets.
resource "aws_iam_role_policy_attachment" "readonly" {
  role       = aws_iam_role.operator["readonly"].name
  policy_arn = "arn:aws:iam::aws:policy/job-function/ViewOnlyAccess"
}

resource "aws_iam_role_policy" "readonly_checks" {
  name = "phase0-checks"
  role = aws_iam_role.operator["readonly"].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "bedrock:Get*", "bedrock:List*", "cloudfront:Get*", "cloudfront:List*",
        "cloudtrail:LookupEvents", "route53:Get*", "route53:List*",
        "ses:Get*", "ses:List*", "sns:Get*", "sns:List*",
      ]
      Resource = "*"
    }]
  })
}

# Admin is for applying Terraform. It replaces the Aibot keys' AdministratorAccess
# with one-hour sessions, and cannot touch mail in eu-west-1 (probility.io).
# The deny limits accidents only: an administrator can edit its own policies.
resource "aws_iam_role_policy_attachment" "admin" {
  role       = aws_iam_role.operator["admin"].name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}

resource "aws_iam_role_policy" "admin_guard" {
  name = "protect-eu-west-1-mail"
  role = aws_iam_role.operator["admin"].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Deny"
      Action    = ["ses:*", "workmail:*"]
      Resource  = "*"
      Condition = { StringEquals = { "aws:RequestedRegion" = "eu-west-1" } }
    }]
  })
}

resource "aws_rolesanywhere_profile" "this" {
  name             = "openclaw-operator"
  enabled          = true
  duration_seconds = 3600
  role_arns        = [for r in aws_iam_role.operator : r.arn]
}

output "credential_process" {
  description = "Line for ~/.aws/config, per role. Replace CERT and KEY with your file paths."
  value = {
    for k, r in aws_iam_role.operator : k => "credential_process = aws_signing_helper credential-process --certificate CERT --private-key KEY --trust-anchor-arn ${aws_rolesanywhere_trust_anchor.this.arn} --profile-arn ${aws_rolesanywhere_profile.this.arn} --role-arn ${r.arn}"
  }
}
