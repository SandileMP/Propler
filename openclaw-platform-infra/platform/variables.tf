variable "owner_whatsapp_number" {
  description = "Your WhatsApp number in E.164 form (+27...). The only sender the agents obey."
  type        = string
  validation {
    condition     = can(regex("^\\+[1-9][0-9]{7,14}$", var.owner_whatsapp_number))
    error_message = "Use E.164, for example +27821234567."
  }
}

variable "whatsapp_group_ids" {
  description = "Group IDs (...@g.us) keyed hq, pm, dev, marketing, seo. Groups stay closed until listed."
  type        = map(string)
  default     = {}
  validation {
    condition = alltrue([for k, v in var.whatsapp_group_ids :
    contains(["hq", "pm", "dev", "marketing", "seo"], k) && endswith(v, "@g.us")])
    error_message = "Keys are hq, pm, dev, marketing, seo and every value ends in @g.us."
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
  default     = "2026.11.35-2"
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
