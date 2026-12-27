variable "name" {
  type = string
}

variable "region" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "task_security_group_id" {
  type = string
}

variable "target_group_arn" {
  type = string
}

variable "image_tag" {
  type = string
}

variable "desired_count" {
  type = number
}

variable "cpu" {
  type    = number
  default = 512
}

variable "memory" {
  type    = number
  default = 1024
}

variable "db_host" {
  type = string
}

variable "db_port" {
  type = number
}

variable "db_name" {
  type = string
}

variable "db_secret_arn" {
  type = string
}

variable "paystack_secret_arn" {
  type = string
}

variable "field_encryption_secret_arn" {
  type = string
}

variable "jobs_secret_arn" {
  type = string
}

variable "malware_scan" {
  type    = string
  default = "stub"
}

variable "documents_bucket_arn" {
  type = string
}

variable "documents_bucket_name" {
  type = string
}

variable "kms_key_arn" {
  type = string
}

variable "ses_identity_arn" {
  type = string
}

variable "ses_from_address" {
  type = string
}

variable "ses_configuration_set" {
  type = string
}

variable "site_origin" {
  type = string
}

variable "tags" {
  type    = map(string)
  default = {}
}
