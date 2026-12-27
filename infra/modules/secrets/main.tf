resource "random_password" "field_encryption" {
  length  = 48
  special = false
}

resource "aws_secretsmanager_secret" "paystack" {
  name                    = "${var.name}/paystack"
  kms_key_id              = var.kms_key_arn
  recovery_window_in_days = 30
  tags                    = var.tags
}

resource "aws_secretsmanager_secret_version" "paystack" {
  secret_id = aws_secretsmanager_secret.paystack.id
  secret_string = jsonencode({
    PAYSTACK_SECRET_KEY = ""
    PAYSTACK_PUBLIC_KEY = ""
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

resource "aws_secretsmanager_secret" "field_encryption" {
  name                    = "${var.name}/field-encryption"
  kms_key_id              = var.kms_key_arn
  recovery_window_in_days = 30
  tags                    = var.tags
}

resource "aws_secretsmanager_secret_version" "field_encryption" {
  secret_id     = aws_secretsmanager_secret.field_encryption.id
  secret_string = random_password.field_encryption.result
}

resource "random_password" "reminder_job" {
  length  = 48
  special = false
}

resource "random_password" "scan_job" {
  length  = 48
  special = false
}

resource "aws_secretsmanager_secret" "jobs" {
  name                    = "${var.name}/jobs"
  kms_key_id              = var.kms_key_arn
  recovery_window_in_days = 30
  tags                    = var.tags
}

resource "aws_secretsmanager_secret_version" "jobs" {
  secret_id = aws_secretsmanager_secret.jobs.id
  secret_string = jsonencode({
    REMINDER_JOB_SECRET = random_password.reminder_job.result
    SCAN_JOB_SECRET     = random_password.scan_job.result
  })
}
