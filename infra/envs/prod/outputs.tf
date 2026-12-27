output "alb_dns_name" {
  value = module.edge.alb_dns_name
}

output "ecr_repository_url" {
  value = module.compute.ecr_repository_url
}

output "ecs_cluster_name" {
  value = module.compute.cluster_name
}

output "ecs_service_name" {
  value = module.compute.service_name
}

output "task_definition_family" {
  value = module.compute.task_definition_family
}

output "documents_bucket" {
  value = module.documents.bucket_name
}

output "paystack_secret_arn" {
  value = module.secrets.paystack_secret_arn
}

output "db_secret_arn" {
  value = module.database.master_secret_arn
}

output "alarm_topic_arn" {
  value = module.observability.alarm_topic_arn
}

output "github_plan_role_arn" {
  value = module.cicd.plan_role_arn
}

output "github_apply_role_arn" {
  value = module.cicd.apply_role_arn
}

output "certificate_validation_records" {
  value = module.edge.certificate_validation_records
}

output "ses_dkim_tokens" {
  value = module.email.dkim_tokens
}

output "inbound_mx_record" {
  value = module.inbound_mail.inbound_mx_record
}

output "inbound_mx_published" {
  value = module.inbound_mail.mx_published
}

output "hosted_zone_id" {
  value = local.hosted_zone_id
}
