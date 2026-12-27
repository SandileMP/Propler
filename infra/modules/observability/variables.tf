variable "name" {
  type = string
}

variable "alarm_email" {
  type = string
}

variable "kms_key_arn" {
  type = string
}

variable "alb_arn_suffix" {
  type = string
}

variable "target_group_arn_suffix" {
  type = string
}

variable "cluster_name" {
  type = string
}

variable "service_name" {
  type = string
}

variable "db_instance_id" {
  type = string
}

variable "monthly_budget_usd" {
  type = number
}

variable "tags" {
  type    = map(string)
  default = {}
}
