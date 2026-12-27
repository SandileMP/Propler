variable "name" {
  type = string
}

variable "account_id" {
  type = string
}

variable "region" {
  type = string
}

variable "domain_name" {
  type = string
}

variable "support_address" {
  type = string
}

variable "forward_to" {
  type = string
}

variable "dns_enabled" {
  type = bool
}

variable "inbound_mx_enabled" {
  type        = bool
  description = "Publish the apex MX record. Leave false until current mail DNS has been inventoried and Sandile approves the record."
}

variable "hosted_zone_id" {
  type    = string
  default = ""
}

variable "retention_days" {
  type    = number
  default = 7
}

variable "tags" {
  type    = map(string)
  default = {}
}
