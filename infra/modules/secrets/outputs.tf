output "paystack_secret_arn" {
  value = aws_secretsmanager_secret.paystack.arn
}

output "field_encryption_secret_arn" {
  value = aws_secretsmanager_secret.field_encryption.arn
}
