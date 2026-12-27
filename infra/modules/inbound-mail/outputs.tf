output "bucket_name" {
  value = aws_s3_bucket.mail.id
}

output "forwarder_function_name" {
  value = aws_lambda_function.forward.function_name
}

output "inbound_mx_record" {
  value = "10 inbound-smtp.${var.region}.amazonaws.com"
}

output "mx_published" {
  value = var.dns_enabled && var.inbound_mx_enabled
}
