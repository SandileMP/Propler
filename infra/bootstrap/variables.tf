variable "region" {
  type        = string
  description = "Region for the Terraform state bucket. Cape Town keeps state metadata in South Africa."
  default     = "af-south-1"
}

variable "account_id" {
  type        = string
  description = "AWS account that owns the state bucket."
  default     = "564663679712"
}

variable "state_bucket_name" {
  type        = string
  description = "Globally unique state bucket name."
  default     = "propler-tfstate-564663679712-af-south-1"
}
