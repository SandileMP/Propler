# Propler's own mail server: one small server, its own network, its own state.
terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.70" }
  }
  backend "s3" {
    bucket       = "openclaw-tfstate-564663679712"
    key          = "mail/terraform.tfstate"
    region       = "af-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region              = "af-south-1"
  allowed_account_ids = ["564663679712"]
  default_tags {
    tags = { Project = "propler-mail", ManagedBy = "terraform" }
  }
}

variable "receive_mail" {
  description = "Publishes the MX record, which sends propler.co.za's incoming mail here."
  type        = bool
  default     = true
}

locals {
  account = "564663679712"
  region  = "af-south-1"
  name    = "propler-mail"
  domain  = "propler.co.za"
  zone_id = "Z02532392YFN75YFXXBW2"
  mail    = "mail.${local.domain}"
  webmail = "webmail.${local.domain}"
  files   = "${path.module}/files"
}

data "aws_kms_alias" "platform" { name = "alias/openclaw-platform-kms" }
data "aws_ssm_parameter" "ami" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
}

# --- Network: separate from the bots' network ---
resource "aws_vpc" "this" {
  cidr_block           = "10.43.0.0/24"
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = local.name }
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = local.name }
}

resource "aws_subnet" "public" {
  vpc_id            = aws_vpc.this.id
  cidr_block        = "10.43.0.0/26"
  availability_zone = "${local.region}a"
  tags              = { Name = local.name }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.this.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.this.id
  }
  tags = { Name = local.name }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_security_group" "this" {
  name        = local.name
  description = "Mail server: mail and web in, no SSH"
  vpc_id      = aws_vpc.this.id
}

resource "aws_vpc_security_group_ingress_rule" "this" {
  for_each          = { smtp = 25, http = 80, https = 443, submissions = 465, imaps = 993 }
  security_group_id = aws_security_group.this.id
  description       = each.key
  ip_protocol       = "tcp"
  from_port         = each.value
  to_port           = each.value
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_egress_rule" "this" {
  for_each          = { http = 80, https = 443 }
  security_group_id = aws_security_group.this.id
  description       = each.key
  ip_protocol       = "tcp"
  from_port         = each.value
  to_port           = each.value
  cidr_ipv4         = "0.0.0.0/0"
}

# --- Server ---
resource "aws_iam_role" "host" {
  name = "${local.name}-host"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "ec2.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.host.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

# The AWS-managed policy above can read every parameter in the account; this keeps the server to its own.
resource "aws_iam_role_policy" "secrets" {
  name = "own-secrets-only"
  role = aws_iam_role.host.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "ssm:GetParametersByPath"
        Resource = "arn:aws:ssm:${local.region}:${local.account}:parameter/propler-mail"
      },
      {
        Effect      = "Deny"
        Action      = ["ssm:GetParameter", "ssm:GetParameters", "ssm:GetParametersByPath", "ssm:GetParameterHistory"]
        NotResource = ["arn:aws:ssm:${local.region}:${local.account}:parameter/propler-mail", "arn:aws:ssm:${local.region}:${local.account}:parameter/propler-mail/*"]
      },
      {
        Effect    = "Allow"
        Action    = "kms:Decrypt"
        Resource  = data.aws_kms_alias.platform.target_key_arn
        Condition = { StringLike = { "kms:EncryptionContext:PARAMETER_ARN" = "arn:aws:ssm:${local.region}:${local.account}:parameter/propler-mail/*" } }
      },
    ]
  })
}

# Outgoing mail: only as @propler.co.za.
resource "aws_iam_role_policy" "ses" {
  name = "send-as-propler-only"
  role = aws_iam_role.host.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = ["ses:SendEmail", "ses:SendRawEmail"]
      Resource  = "*"
      Condition = { StringLike = { "ses:FromAddress" = "*@${local.domain}" } }
    }]
  })
}

resource "aws_iam_instance_profile" "host" {
  name = local.name
  role = aws_iam_role.host.name
}

# Everyone's mail lives here. Daily snapshots below.
resource "aws_ebs_volume" "data" {
  availability_zone = aws_subnet.public.availability_zone
  size              = 20
  type              = "gp3"
  encrypted         = true
  kms_key_id        = data.aws_kms_alias.platform.target_key_arn
  tags              = { Name = "${local.name}-data", Backup = local.name }
  lifecycle { prevent_destroy = true }
}

resource "aws_eip" "this" {
  domain = "vpc"
  tags   = { Name = local.name }
}

resource "aws_eip_association" "this" {
  allocation_id = aws_eip.this.id
  instance_id   = aws_instance.this.id
}

resource "aws_volume_attachment" "data" {
  device_name                    = "/dev/sdf"
  volume_id                      = aws_ebs_volume.data.id
  instance_id                    = aws_instance.this.id
  stop_instance_before_detaching = true
}

# Changing any file in files/ replaces the server. The mail disk and the address stay the same.
resource "aws_instance" "this" {
  ami                         = data.aws_ssm_parameter.ami.value
  instance_type               = "t4g.small"
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.this.id]
  iam_instance_profile        = aws_iam_instance_profile.host.name
  associate_public_ip_address = true
  user_data_replace_on_change = true
  user_data_base64 = base64gzip(templatefile("${path.module}/user-data.sh", {
    region = local.region
    volume = replace(aws_ebs_volume.data.id, "-", "")
    files  = { for f in fileset(local.files, "*") : f => filebase64("${local.files}/${f}") }
    conf   = <<-E
      DATA=/data
      DOMAIN=${local.domain}
      MAIL_HOST=${local.mail}
      WEBMAIL_HOST=${local.webmail}
      ACME_EMAIL=postmaster@${local.domain}
      BIND=
      TLS_MODE=
    E
  }))

  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  credit_specification { cpu_credits = "standard" }

  root_block_device {
    encrypted   = true
    kms_key_id  = data.aws_kms_alias.platform.target_key_arn
    volume_type = "gp3"
    volume_size = 12
  }

  tags = { Name = local.name }

  lifecycle { ignore_changes = [ami] }

  depends_on = [aws_iam_role_policy.secrets, aws_iam_role_policy_attachment.ssm, aws_route_table_association.public]
}

# --- Daily backups, kept for 14 days ---
resource "aws_iam_role" "dlm" {
  name = "${local.name}-backup"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "dlm.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy_attachment" "dlm" {
  role       = aws_iam_role.dlm.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSDataLifecycleManagerServiceRole"
}

resource "aws_dlm_lifecycle_policy" "data" {
  description        = "Propler mail daily snapshots"
  execution_role_arn = aws_iam_role.dlm.arn
  policy_details {
    resource_types = ["VOLUME"]
    target_tags    = { Backup = local.name }
    schedule {
      name      = "daily"
      copy_tags = true
      create_rule {
        interval      = 24
        interval_unit = "HOURS"
        times         = ["00:17"]
      }
      retain_rule { count = 14 }
    }
  }
}

# --- DNS ---
resource "aws_route53_record" "host" {
  for_each = toset(["mail", "webmail", "autoconfig", "autodiscover"])
  zone_id  = local.zone_id
  name     = "${each.key}.${local.domain}"
  type     = "A"
  ttl      = 300
  records  = [aws_eip.this.public_ip]
}

resource "aws_route53_record" "srv" {
  for_each = {
    _imaps       = 993
    _submissions = 465
    _caldavs     = 443
    _carddavs    = 443
  }
  zone_id = local.zone_id
  name    = "${each.key}._tcp.${local.domain}"
  type    = "SRV"
  ttl     = 300
  records = ["0 1 ${each.value} ${local.mail}"]
}

resource "aws_route53_record" "mx" {
  count   = var.receive_mail ? 1 : 0
  zone_id = local.zone_id
  name    = local.domain
  type    = "MX"
  ttl     = 300
  records = ["10 ${local.mail}"]
}

output "address" { value = aws_eip.this.public_ip }
output "instance" { value = aws_instance.this.id }
