# ==============================================================================
# Propler full serverless application (OpenNext v3 on Lambda arm64 + DynamoDB)
# ==============================================================================

variable "checkout_enabled" {
  description = "Enable live Paystack checkout and swap waitlist CTAs to registration"
  type        = bool
  default     = true
}

variable "origin_verify_secret" {
  description = "Shared secret sent by CloudFront as x-origin-verify and checked by Next.js middleware"
  type        = string
  sensitive   = true
}

variable "open_next_dir" {
  description = "Path to extracted .open-next build directory"
  type        = string
  default     = "/workspace/propler-app-deploy-f4230aa/.open-next"
}

# ---------- DynamoDB: Application single-table + OpenNext tag cache ----------
resource "aws_dynamodb_table" "app" {
  name                        = "propler-prod"
  billing_mode                = "PAY_PER_REQUEST"
  hash_key                    = "pk"
  range_key                   = "sk"
  deletion_protection_enabled = true

  attribute {
    name = "pk"
    type = "S"
  }
  attribute {
    name = "sk"
    type = "S"
  }
  attribute {
    name = "gsi1pk"
    type = "S"
  }
  attribute {
    name = "gsi1sk"
    type = "S"
  }
  attribute {
    name = "gsi2pk"
    type = "S"
  }
  attribute {
    name = "gsi2sk"
    type = "S"
  }
  attribute {
    name = "gsi3pk"
    type = "S"
  }
  attribute {
    name = "gsi3sk"
    type = "S"
  }

  global_secondary_index {
    name            = "gsi1"
    hash_key        = "gsi1pk"
    range_key       = "gsi1sk"
    projection_type = "ALL"
  }
  global_secondary_index {
    name            = "gsi2"
    hash_key        = "gsi2pk"
    range_key       = "gsi2sk"
    projection_type = "ALL"
  }
  global_secondary_index {
    name            = "gsi3"
    hash_key        = "gsi3pk"
    range_key       = "gsi3sk"
    projection_type = "ALL"
  }

  ttl {
    attribute_name = "ttl"
    enabled        = true
  }

  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

resource "aws_dynamodb_table" "open_next_cache" {
  name                        = "propler-prod-open-next-cache"
  billing_mode                = "PAY_PER_REQUEST"
  hash_key                    = "tag"
  range_key                   = "path"
  deletion_protection_enabled = true

  attribute {
    name = "tag"
    type = "S"
  }
  attribute {
    name = "path"
    type = "S"
  }
  attribute {
    name = "revalidatedAt"
    type = "N"
  }

  global_secondary_index {
    name            = "revalidate"
    hash_key        = "path"
    range_key       = "revalidatedAt"
    projection_type = "ALL"
  }

  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

# ---------- KMS key for customer KYC / company documents ----------
resource "aws_kms_key" "documents" {
  description             = "Propler customer documents SSE-KMS key (POPIA)"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_kms_alias" "documents" {
  name          = "alias/propler-prod-documents"
  target_key_id = aws_kms_key.documents.key_id
}

# ---------- S3: Static assets bucket (CloudFront OAC) ----------
resource "aws_s3_bucket" "assets" {
  bucket = "propler-prod-assets-${data.aws_caller_identity.me.account_id}"
}

resource "aws_s3_bucket_public_access_block" "assets" {
  bucket                  = aws_s3_bucket.assets.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "assets" {
  bucket = aws_s3_bucket.assets.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}

resource "aws_cloudfront_origin_access_control" "assets" {
  name                              = "propler-prod-assets-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_iam_policy_document" "assets" {
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.assets.arn}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "assets" {
  bucket = aws_s3_bucket.assets.id
  policy = data.aws_iam_policy_document.assets.json
}

# ---------- S3: OpenNext ISR cache bucket ----------
resource "aws_s3_bucket" "open_next_cache" {
  bucket = "propler-prod-open-next-cache-${data.aws_caller_identity.me.account_id}"
}

resource "aws_s3_bucket_public_access_block" "open_next_cache" {
  bucket                  = aws_s3_bucket.open_next_cache.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "open_next_cache" {
  bucket = aws_s3_bucket.open_next_cache.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}

# ---------- S3: Private customer documents bucket (SSE-KMS + CORS) ----------
resource "aws_s3_bucket" "documents" {
  bucket = "propler-prod-documents-${data.aws_caller_identity.me.account_id}"
}

resource "aws_s3_bucket_public_access_block" "documents" {
  bucket                  = aws_s3_bucket.documents.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "documents" {
  bucket = aws_s3_bucket.documents.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "documents" {
  bucket = aws_s3_bucket.documents.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.documents.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_cors_configuration" "documents" {
  bucket = aws_s3_bucket.documents.id
  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["PUT", "GET", "HEAD"]
    allowed_origins = ["https://${var.domain}", "https://www.${var.domain}"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

# ---------- Secrets Manager (no version in Terraform; populated via CLI at apply time) ----------
resource "aws_secretsmanager_secret" "app" {
  name                    = "propler-prod/app"
  description             = "Propler runtime secrets (Paystack, field encryption, reminder secret)"
  recovery_window_in_days = 7
}

# ---------- SQS FIFO queue for OpenNext ISR revalidation ----------
resource "aws_sqs_queue" "revalidation" {
  name                        = "propler-prod-revalidation.fifo"
  fifo_queue                  = true
  content_based_deduplication = false
  visibility_timeout_seconds  = 60
  message_retention_seconds   = 86400
  sqs_managed_sse_enabled     = true
}

# ---------- SES domain identity + Route 53 DKIM/SPF/DMARC (ADD only) ----------
resource "aws_sesv2_email_identity" "domain" {
  email_identity = var.domain
}

resource "aws_route53_record" "ses_dkim" {
  count   = 3
  zone_id = var.zone_id
  name    = "${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.domain}"
  type    = "CNAME"
  ttl     = 300
  records = ["${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}.dkim.af-south-1.amazonses.com"]
}

resource "aws_route53_record" "ses_spf" {
  zone_id = var.zone_id
  name    = var.domain
  type    = "TXT"
  ttl     = 300
  records = ["v=spf1 include:amazonses.com ~all"]
}

resource "aws_route53_record" "ses_dmarc" {
  zone_id = var.zone_id
  name    = "_dmarc.${var.domain}"
  type    = "TXT"
  ttl     = 300
  records = ["v=DMARC1; p=none; rua=mailto:${var.alert_email}"]
}

# ---------- Lambda archives ----------
data "archive_file" "server" {
  type        = "zip"
  source_dir  = "${var.open_next_dir}/server-functions/default"
  output_path = "${path.module}/.server.zip"
}

data "archive_file" "image" {
  type        = "zip"
  source_dir  = "${var.open_next_dir}/image-optimization-function"
  output_path = "${path.module}/.image.zip"
}

data "archive_file" "revalidation" {
  type        = "zip"
  source_dir  = "${var.open_next_dir}/revalidation-function"
  output_path = "${path.module}/.revalidation.zip"
}

data "archive_file" "dynamodb_provider" {
  type        = "zip"
  source_dir  = "${var.open_next_dir}/dynamodb-provider"
  output_path = "${path.module}/.dynamodb-provider.zip"
}

data "archive_file" "reminder" {
  type        = "zip"
  source_dir  = "${path.module}/lambda-reminder"
  output_path = "${path.module}/.reminder.zip"
}

# ---------- Lambda 1: OpenNext Server Function (streaming, arm64) ----------
resource "aws_cloudwatch_log_group" "server" {
  name              = "/aws/lambda/propler-prod-server"
  retention_in_days = 30
}

resource "aws_iam_role" "server" {
  name = "propler-prod-server-lambda"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "server" {
  name = "propler-prod-server-policy"
  role = aws_iam_role.server.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem", "dynamodb:Query", "dynamodb:UpdateItem"]
        Resource = [aws_dynamodb_table.app.arn, "${aws_dynamodb_table.app.arn}/index/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:Query", "dynamodb:BatchWriteItem"]
        Resource = [aws_dynamodb_table.open_next_cache.arn, "${aws_dynamodb_table.open_next_cache.arn}/index/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
        Resource = [aws_s3_bucket.open_next_cache.arn, "${aws_s3_bucket.open_next_cache.arn}/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject", "s3:HeadObject"]
        Resource = ["${aws_s3_bucket.documents.arn}/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["kms:Encrypt", "kms:Decrypt", "kms:GenerateDataKey"]
        Resource = [aws_kms_key.documents.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = [aws_sesv2_email_identity.domain.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["secretsmanager:GetSecretValue"]
        Resource = [aws_secretsmanager_secret.app.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["sqs:SendMessage"]
        Resource = [aws_sqs_queue.revalidation.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.server.arn}:*"
      }
    ]
  })
}

resource "aws_lambda_function" "server" {
  function_name    = "propler-prod-server"
  role             = aws_iam_role.server.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.server.output_path
  source_code_hash = data.archive_file.server.output_base64sha256
  memory_size      = 1024
  timeout          = 30

  environment {
    variables = {
      NODE_ENV                  = "production"
      DYNAMODB_TABLE            = aws_dynamodb_table.app.name
      SITE_ORIGIN               = "https://${var.domain}"
      CHECKOUT_ENABLED          = var.checkout_enabled ? "true" : "false"
      APP_SECRETS_ARN           = aws_secretsmanager_secret.app.arn
      ADMIN_EMAILS              = var.alert_email
      SES_FROM_ADDRESS          = "no-reply@${var.domain}"
      DOCUMENTS_BUCKET          = aws_s3_bucket.documents.bucket
      DOCUMENTS_KMS_KEY_ID      = aws_kms_key.documents.arn
      CACHE_BUCKET_NAME         = aws_s3_bucket.open_next_cache.bucket
      CACHE_BUCKET_KEY_PREFIX   = "_cache"
      CACHE_BUCKET_REGION       = "af-south-1"
      CACHE_DYNAMO_TABLE        = aws_dynamodb_table.open_next_cache.name
      REVALIDATION_QUEUE_URL    = aws_sqs_queue.revalidation.url
      REVALIDATION_QUEUE_REGION = "af-south-1"
      KYC_PROVIDER              = "manual"
      DOCUMENT_STORAGE          = "s3"
      MALWARE_SCAN              = "stub"
      DOMAIN_PROVIDER           = "sample"
      ORIGIN_VERIFY_SECRET      = var.origin_verify_secret
    }
  }

  depends_on = [aws_cloudwatch_log_group.server]
}

resource "aws_lambda_function_url" "server" {
  function_name      = aws_lambda_function.server.function_name
  authorization_type = "NONE"
  invoke_mode        = "RESPONSE_STREAM"
}

# ---------- Lambda 2: OpenNext Image Optimization Function (arm64) ----------
resource "aws_cloudwatch_log_group" "image" {
  name              = "/aws/lambda/propler-prod-image"
  retention_in_days = 30
}

resource "aws_iam_role" "image" {
  name = "propler-prod-image-lambda"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "image" {
  name = "propler-prod-image-policy"
  role = aws_iam_role.image.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject"]
        Resource = ["${aws_s3_bucket.assets.arn}/_assets/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.image.arn}:*"
      }
    ]
  })
}

resource "aws_lambda_function" "image" {
  function_name    = "propler-prod-image"
  role             = aws_iam_role.image.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.image.output_path
  source_code_hash = data.archive_file.image.output_base64sha256
  memory_size      = 1024
  timeout          = 25

  environment {
    variables = {
      BUCKET_NAME       = aws_s3_bucket.assets.bucket
      BUCKET_KEY_PREFIX = "_assets"
    }
  }

  depends_on = [aws_cloudwatch_log_group.image]
}

resource "aws_lambda_function_url" "image" {
  function_name      = aws_lambda_function.image.function_name
  authorization_type = "NONE"
  invoke_mode        = "BUFFERED"
}

# ---------- Lambda 3: OpenNext ISR Revalidation Function (SQS consumer) ----------
resource "aws_cloudwatch_log_group" "revalidation" {
  name              = "/aws/lambda/propler-prod-revalidation"
  retention_in_days = 30
}

resource "aws_iam_role" "revalidation" {
  name = "propler-prod-revalidation-lambda"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "revalidation" {
  name = "propler-prod-revalidation-policy"
  role = aws_iam_role.revalidation.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes", "sqs:ChangeMessageVisibility"]
        Resource = [aws_sqs_queue.revalidation.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.revalidation.arn}:*"
      }
    ]
  })
}

resource "aws_lambda_function" "revalidation" {
  function_name    = "propler-prod-revalidation"
  role             = aws_iam_role.revalidation.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.revalidation.output_path
  source_code_hash = data.archive_file.revalidation.output_base64sha256
  memory_size      = 256
  timeout          = 30

  depends_on = [aws_cloudwatch_log_group.revalidation]
}

resource "aws_lambda_event_source_mapping" "revalidation" {
  event_source_arn = aws_sqs_queue.revalidation.arn
  function_name    = aws_lambda_function.revalidation.arn
  batch_size       = 5
}

# ---------- Lambda 4: OpenNext Tag-Cache Init Function (invoked once after deploy) ----------
resource "aws_cloudwatch_log_group" "dynamodb_provider" {
  name              = "/aws/lambda/propler-prod-open-next-init"
  retention_in_days = 30
}

resource "aws_iam_role" "dynamodb_provider" {
  name = "propler-prod-open-next-init-lambda"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "dynamodb_provider" {
  name = "propler-prod-open-next-init-policy"
  role = aws_iam_role.dynamodb_provider.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["dynamodb:BatchWriteItem", "dynamodb:PutItem", "dynamodb:Query", "dynamodb:DeleteItem"]
        Resource = [aws_dynamodb_table.open_next_cache.arn, "${aws_dynamodb_table.open_next_cache.arn}/index/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.dynamodb_provider.arn}:*"
      }
    ]
  })
}

resource "aws_lambda_function" "dynamodb_provider" {
  function_name    = "propler-prod-open-next-init"
  role             = aws_iam_role.dynamodb_provider.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.dynamodb_provider.output_path
  source_code_hash = data.archive_file.dynamodb_provider.output_base64sha256
  memory_size      = 256
  timeout          = 60

  environment {
    variables = {
      CACHE_BUCKET_REGION = "af-south-1"
      CACHE_DYNAMO_TABLE  = aws_dynamodb_table.open_next_cache.name
    }
  }

  depends_on = [aws_cloudwatch_log_group.dynamodb_provider]
}

# ---------- Lambda 5 + EventBridge Scheduler: Daily compliance reminder job ----------
resource "aws_cloudwatch_log_group" "reminder" {
  name              = "/aws/lambda/propler-prod-reminder-caller"
  retention_in_days = 30
}

resource "aws_iam_role" "reminder" {
  name = "propler-prod-reminder-caller-lambda"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "reminder" {
  name = "propler-prod-reminder-caller-policy"
  role = aws_iam_role.reminder.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["secretsmanager:GetSecretValue"]
        Resource = [aws_secretsmanager_secret.app.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.reminder.arn}:*"
      }
    ]
  })
}

resource "aws_lambda_function" "reminder" {
  function_name    = "propler-prod-reminder-caller"
  role             = aws_iam_role.reminder.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.reminder.output_path
  source_code_hash = data.archive_file.reminder.output_base64sha256
  memory_size      = 128
  timeout          = 30

  environment {
    variables = {
      APP_SECRETS_ARN = aws_secretsmanager_secret.app.arn
      REMINDER_URL    = "https://${var.domain}/api/internal/reminders"
    }
  }

  depends_on = [aws_cloudwatch_log_group.reminder]
}

resource "aws_iam_role" "scheduler_reminder" {
  name = "propler-prod-reminder-scheduler"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "scheduler.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "scheduler_reminder" {
  name = "propler-prod-reminder-scheduler-invoke"
  role = aws_iam_role.scheduler_reminder.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["lambda:InvokeFunction"]
      Resource = [aws_lambda_function.reminder.arn]
    }]
  })
}

resource "aws_scheduler_schedule" "daily_reminders" {
  name                         = "propler-prod-daily-reminders"
  schedule_expression          = "cron(0 8 * * ? *)"
  schedule_expression_timezone = "Africa/Johannesburg"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.reminder.arn
    role_arn = aws_iam_role.scheduler_reminder.arn
  }
}

# ---------- CloudWatch Alarms -> existing propler-alerts SNS topic ----------
resource "aws_cloudwatch_metric_alarm" "server_errors" {
  alarm_name          = "propler-prod-server-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.server.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "server_throttles" {
  alarm_name          = "propler-prod-server-throttles"
  namespace           = "AWS/Lambda"
  metric_name         = "Throttles"
  dimensions          = { FunctionName = aws_lambda_function.server.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "image_errors" {
  alarm_name          = "propler-prod-image-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.image.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "revalidation_errors" {
  alarm_name          = "propler-prod-revalidation-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.revalidation.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "reminder_errors" {
  alarm_name          = "propler-prod-reminder-errors"
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.reminder.function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}


# ---------- Lambda Function URL public invoke permissions (AWS requires both InvokeFunctionUrl & InvokeFunction) ----------
resource "aws_lambda_permission" "server_url_invoke" {
  statement_id  = "AllowPublicFunctionUrlInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.server.function_name
  principal     = "*"
}

resource "aws_lambda_permission" "image_url_invoke" {
  statement_id  = "AllowPublicFunctionUrlInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.image.function_name
  principal     = "*"
}

# ---------- Outputs ----------
output "app_table" { value = aws_dynamodb_table.app.name }
output "cache_table" { value = aws_dynamodb_table.open_next_cache.name }
output "assets_bucket" { value = aws_s3_bucket.assets.bucket }
output "cache_bucket" { value = aws_s3_bucket.open_next_cache.bucket }
output "documents_bucket" { value = aws_s3_bucket.documents.bucket }
output "documents_kms_key_arn" { value = aws_kms_key.documents.arn }
output "app_secret_arn" { value = aws_secretsmanager_secret.app.arn }
output "server_function_url" { value = aws_lambda_function_url.server.function_url }
output "image_function_url" { value = aws_lambda_function_url.image.function_url }
output "init_function_name" { value = aws_lambda_function.dynamodb_provider.function_name }
output "reminder_function_name" { value = aws_lambda_function.reminder.function_name }
