variable "region" {
  type    = string
  default = "af-south-1"
}

variable "account_id" {
  type    = string
  default = "564663679712"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "domain_name" {
  type    = string
  default = "propler.co.za"
}

variable "dns_enabled" {
  type        = bool
  description = "Publish ACM, SES and alias records into the existing hosted zone. Leave false until the zone exists and current DNS has been inventoried."
  default     = false
}

variable "inbound_mx_enabled" {
  type        = bool
  description = "Publish the apex MX record for SES receiving. Leave false until MX, SPF, DKIM and DMARC have been re-inventoried and Sandile approves the record. This flag never overwrites an existing MX record."
  default     = false
}

variable "support_forward_to" {
  type        = string
  description = "Inbox that receives forwarded support mail. SES sandbox delivery requires this address to be verified until production access is granted."
  default     = "sandilephensulo@gmail.com"
}

variable "hosted_zone_lookup" {
  type        = bool
  description = "Read the public hosted zone by domain name. Leave false while Route 53 registration is still processing. This stack never creates or buys the domain or the zone."
  default     = false
}

variable "enable_guardduty_malware" {
  type        = bool
  description = "Create GuardDuty Malware Protection for the documents bucket. Leave false until Sandile accepts the extra cost."
  default     = false
}

variable "hosted_zone_id" {
  type        = string
  description = "Optional override. When empty and hosted_zone_lookup or dns_enabled is true, the zone is read by domain name. This stack never creates or buys the domain."
  default     = ""
}

variable "alarm_email" {
  type        = string
  description = "Placeholder inbox for CloudWatch and budget mail. Replace before apply. The SNS subscription stays pending until the recipient confirms it."
  default     = "ops-alerts@example.com"
}

variable "monthly_budget_usd" {
  type    = number
  default = 150
}

variable "image_tag" {
  type        = string
  description = "Immutable ECR tag. The first apply can use bootstrap with desired_count 0 until an image is pushed."
  default     = "bootstrap"
}

variable "desired_count" {
  type    = number
  default = 0
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "github_repository" {
  type    = string
  default = "sandile-phensulo/business-setup"
}

variable "create_github_oidc_provider" {
  type    = bool
  default = true
}

variable "state_bucket_name" {
  type    = string
  default = "propler-tfstate-564663679712-af-south-1"
}
