variable "owner_telegram_id" {
  description = "Your numeric Telegram user ID. Empty means no one can command the agents yet."
  type        = string
  default     = ""
  validation {
    condition     = can(regex("^[0-9]*$", var.owner_telegram_id))
    error_message = "Use the numeric user ID, not a username or phone number."
  }
}

variable "telegram_group_id" {
  description = "ID (-100...) of the group the bots share. Empty keeps all groups closed."
  type        = string
  default     = ""
  validation {
    condition     = can(regex("^(-[0-9]+)?$", var.telegram_group_id))
    error_message = "A Telegram group ID is a negative number."
  }
}

variable "tailnet_domain" {
  description = "Tailnet DNS name, for example tail1234.ts.net."
  type        = string
}

variable "enable_tailscale" {
  description = "Private web dashboard. Needs hq/TS_AUTHKEY and a real tailnet_domain."
  type        = bool
  default     = false
}

variable "image_tag" {
  description = "Tag pushed to the openclaw-runtime ECR repository."
  type        = string
  default     = "2026.11.35-4"
}

# hq runs all the time. Set 0 to stop it.
variable "hq_desired_count" {
  type    = number
  default = 1
}

variable "builder_desired_count" {
  description = "web-builder is started on demand so it is not billed while idle."
  type        = number
  default     = 0
}

variable "hq_size" {
  type    = object({ cpu = number, memory = number })
  default = { cpu = 2048, memory = 3584 }
}

variable "builder_size" {
  type    = object({ cpu = number, memory = number })
  default = { cpu = 2048, memory = 8192 }
}

variable "alert_email" {
  type    = string
  default = "sandilephensulo@gmail.com"
}

variable "monthly_budget_usd" {
  type    = number
  default = 150
}

variable "host_instance_type" {
  type    = string
  default = "t4g.medium"
}
