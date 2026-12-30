terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.70" }
  }
  backend "s3" {
    bucket       = "openclaw-tfstate-564663679712"
    key          = "platform/terraform.tfstate"
    region       = "af-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region              = "af-south-1"
  allowed_account_ids = ["564663679712"]
  default_tags {
    tags = { Project = "openclaw-platform", ManagedBy = "terraform" }
  }
}

data "aws_availability_zones" "up" { state = "available" }

locals {
  account = "564663679712"
  region  = "af-south-1"
  name    = "openclaw"
  tenant  = "propler"
  ssm     = "arn:aws:ssm:${local.region}:${local.account}:parameter/openclaw/tenants/${local.tenant}"
}
