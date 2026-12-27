data "aws_caller_identity" "current" {}

data "aws_route53_zone" "primary" {
  count        = (var.hosted_zone_lookup || var.dns_enabled) && var.hosted_zone_id == "" ? 1 : 0
  name         = var.domain_name
  private_zone = false
}

locals {
  name = "propler-${var.environment}"
  tags = {
    Project     = "propler"
    Environment = var.environment
    ManagedBy   = "terraform"
    Owner       = "sandile"
  }
  hosted_zone_id = var.hosted_zone_id != "" ? var.hosted_zone_id : try(data.aws_route53_zone.primary[0].zone_id, "")
  site_origin    = var.dns_enabled ? "https://${var.domain_name}" : "http://${module.edge.alb_dns_name}"
  cors_origins = var.dns_enabled ? [
    "https://${var.domain_name}",
    "https://www.${var.domain_name}",
  ] : ["http://${module.edge.alb_dns_name}"]
}

resource "terraform_data" "account_guard" {
  lifecycle {
    precondition {
      condition     = data.aws_caller_identity.current.account_id == var.account_id
      error_message = "This stack is pinned to AWS account ${var.account_id}."
    }
    precondition {
      condition     = !var.dns_enabled || local.hosted_zone_id != ""
      error_message = "dns_enabled needs an existing hosted zone. Set hosted_zone_lookup after registration finishes, or pass hosted_zone_id."
    }
  }
}

module "kms" {
  source     = "../../modules/kms"
  name       = local.name
  account_id = var.account_id
  region     = var.region
  tags       = local.tags
}

module "network" {
  source = "../../modules/network"
  name   = local.name
  tags   = local.tags
}

module "database" {
  source            = "../../modules/database"
  name              = local.name
  subnet_ids        = module.network.private_subnet_ids
  security_group_id = module.network.database_security_group_id
  kms_key_arn       = module.kms.key_arn
  instance_class    = var.db_instance_class
  tags              = local.tags
}

module "documents" {
  source       = "../../modules/documents"
  bucket_name  = "${local.name}-documents-${var.account_id}"
  kms_key_arn  = module.kms.key_arn
  cors_origins = local.cors_origins
  tags         = local.tags
}

module "email" {
  source         = "../../modules/email"
  name           = local.name
  domain_name    = var.domain_name
  dns_enabled    = var.dns_enabled
  hosted_zone_id = local.hosted_zone_id
  tags           = local.tags
}

module "inbound_mail" {
  source             = "../../modules/inbound-mail"
  name               = local.name
  account_id         = var.account_id
  region             = var.region
  domain_name        = var.domain_name
  support_address    = "support@${var.domain_name}"
  forward_to         = var.support_forward_to
  dns_enabled        = var.dns_enabled
  inbound_mx_enabled = var.inbound_mx_enabled
  hosted_zone_id     = local.hosted_zone_id
  tags               = local.tags
}

module "secrets" {
  source      = "../../modules/secrets"
  name        = local.name
  kms_key_arn = module.kms.key_arn
  tags        = local.tags
}

module "edge" {
  source                = "../../modules/edge"
  name                  = local.name
  vpc_id                = module.network.vpc_id
  public_subnet_ids     = module.network.public_subnet_ids
  alb_security_group_id = module.network.alb_security_group_id
  domain_name           = var.domain_name
  dns_enabled           = var.dns_enabled
  hosted_zone_id        = local.hosted_zone_id
  tags                  = local.tags
}

module "compute" {
  source                      = "../../modules/compute"
  name                        = local.name
  region                      = var.region
  subnet_ids                  = module.network.public_subnet_ids
  task_security_group_id      = module.network.task_security_group_id
  target_group_arn            = module.edge.target_group_arn
  image_tag                   = var.image_tag
  desired_count               = var.desired_count
  db_host                     = module.database.endpoint
  db_port                     = module.database.port
  db_name                     = module.database.database_name
  db_secret_arn               = module.database.master_secret_arn
  paystack_secret_arn         = module.secrets.paystack_secret_arn
  field_encryption_secret_arn = module.secrets.field_encryption_secret_arn
  documents_bucket_arn        = module.documents.bucket_arn
  documents_bucket_name       = module.documents.bucket_name
  jobs_secret_arn             = module.secrets.jobs_secret_arn
  malware_scan                = var.enable_guardduty_malware ? "guardduty" : "stub"
  kms_key_arn                 = module.kms.key_arn
  ses_identity_arn            = module.email.identity_arn
  ses_from_address            = module.email.from_address
  ses_configuration_set       = module.email.configuration_set_name
  site_origin                 = local.site_origin
  tags                        = local.tags
}

module "observability" {
  source                  = "../../modules/observability"
  name                    = local.name
  alarm_email             = var.alarm_email
  kms_key_arn             = module.kms.key_arn
  alb_arn_suffix          = module.edge.alb_arn_suffix
  target_group_arn_suffix = module.edge.target_group_arn_suffix
  cluster_name            = module.compute.cluster_name
  service_name            = module.compute.service_name
  db_instance_id          = module.database.instance_id
  monthly_budget_usd      = var.monthly_budget_usd
  tags                    = local.tags
}

module "jobs" {
  source          = "../../modules/jobs"
  name            = local.name
  site_origin     = local.site_origin
  reminder_secret = module.secrets.reminder_job_secret
  tags            = local.tags
}

resource "aws_guardduty_detector" "this" {
  count  = var.enable_guardduty_malware ? 1 : 0
  enable = true
  tags   = local.tags
}

resource "aws_guardduty_malware_protection_plan" "documents" {
  count = var.enable_guardduty_malware ? 1 : 0
  role  = aws_iam_role.guardduty_malware[0].arn

  protected_resource {
    s3_bucket {
      bucket_name = module.documents.bucket_name
    }
  }

  actions {
    tagging {
      status = "ENABLED"
    }
  }

  tags = local.tags
}

data "aws_iam_policy_document" "guardduty_malware_assume" {
  count = var.enable_guardduty_malware ? 1 : 0
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["malware-protection-plan.guardduty.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "guardduty_malware" {
  count              = var.enable_guardduty_malware ? 1 : 0
  name               = "${local.name}-guardduty-malware"
  assume_role_policy = data.aws_iam_policy_document.guardduty_malware_assume[0].json
  tags               = local.tags
}

module "cicd" {
  source                      = "../../modules/cicd"
  name                        = local.name
  account_id                  = var.account_id
  region                      = var.region
  github_repository           = var.github_repository
  create_github_oidc_provider = var.create_github_oidc_provider
  state_bucket_arn            = "arn:aws:s3:::${var.state_bucket_name}"
  ecr_repository_arn          = module.compute.ecr_repository_arn
  tags                        = local.tags
}
