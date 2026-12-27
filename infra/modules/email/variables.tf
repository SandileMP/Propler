variable "name" {
  type = string
}

variable "domain_name" {
  type = string
}

variable "dns_enabled" {
  type = bool
}

variable "hosted_zone_id" {
  type    = string
  default = ""
}

variable "tags" {
  type    = map(string)
  default = {}
}
