variable "owner_slack_user_id" {
  description = "The only Slack user allowed to talk to the agents (U...)."
  type        = string
  validation {
    condition     = can(regex("^U[A-Z0-9]{6,}$", var.owner_slack_user_id))
    error_message = "Use a Slack member ID, which starts with U."
  }
}

variable "slack_channel_ids" {
  description = "Slack channel IDs (C...), keyed hq, pm, dev, marketing, seo."
  type        = map(string)
  validation {
    condition     = length(setsubtract(["hq", "pm", "dev", "marketing", "seo"], keys(var.slack_channel_ids))) == 0
    error_message = "Provide hq, pm, dev, marketing and seo."
  }
}

variable "tailnet_domain" {
  description = "Tailnet DNS name, for example tail1234.ts.net."
  type        = string
}

variable "enable_tailscale" {
  type    = bool
  default = true
}

variable "image_tag" {
  description = "Tag pushed to the openclaw-runtime ECR repository."
  type        = string
  default     = "2026.11.35-1"
}

# Both services start at 0. Raise after the image is pushed and the secrets exist.
variable "hq_desired_count" {
  type    = number
  default = 0
}

variable "builder_desired_count" {
  description = "web-builder is started on demand so it is not billed while idle."
  type        = number
  default     = 0
}

variable "hq_size" {
  type    = object({ cpu = number, memory = number })
  default = { cpu = 1024, memory = 4096 }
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
