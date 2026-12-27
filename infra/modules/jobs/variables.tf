variable "name" {
  type = string
}

variable "site_origin" {
  type = string
}

variable "reminder_secret" {
  type      = string
  sensitive = true
}

variable "tags" {
  type    = map(string)
  default = {}
}
