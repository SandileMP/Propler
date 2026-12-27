output "paystack_secret_arn" {
  value = aws_secretsmanager_secret.paystack.arn
}

output "field_encryption_secret_arn" {
  value = aws_secretsmanager_secret.field_encryption.arn
}

output "jobs_secret_arn" {
  value = aws_secretsmanager_secret.jobs.arn
}

output "reminder_job_secret" {
  value     = random_password.reminder_job.result
  sensitive = true
}
