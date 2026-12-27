output "configuration_set_name" {
  value = aws_sesv2_configuration_set.this.configuration_set_name
}

output "identity_arn" {
  value = aws_sesv2_email_identity.domain.arn
}

output "from_address" {
  value = "no-reply@${var.domain_name}"
}

output "dkim_tokens" {
  value = aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens
}
