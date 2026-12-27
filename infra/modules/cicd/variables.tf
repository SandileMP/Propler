variable "name" {
  type = string
}

variable "account_id" {
  type = string
}

variable "region" {
  type = string
}

variable "github_repository" {
  type        = string
  description = "GitHub owner/repo allowed to assume the deploy roles, for example sandile-phensulo/business-setup."
}

variable "create_github_oidc_provider" {
  type    = bool
  default = true
}

variable "state_bucket_arn" {
  type = string
}

variable "ecr_repository_arn" {
  type = string
}

variable "tags" {
  type    = map(string)
  default = {}
}
