locals {
  bucket_name = "${var.name}-inbound-mail-${var.account_id}"
  prefix      = "inbound/"
}

resource "terraform_data" "region_guard" {
  lifecycle {
    precondition {
      condition     = var.region == "af-south-1"
      error_message = "Inbound mail for this stack stays in af-south-1. AWS lists inbound-smtp.af-south-1.amazonaws.com as a receiving endpoint."
    }
    precondition {
      condition     = !var.inbound_mx_enabled || (var.dns_enabled && var.hosted_zone_id != "")
      error_message = "inbound_mx_enabled needs dns_enabled and an existing hosted zone. Re-inventory MX, SPF, DKIM and DMARC before publishing MX."
    }
  }
}

resource "aws_kms_key" "mail" {
  description             = "${var.name} inbound support mail"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = var.tags

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AccountAdministration"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${var.account_id}:root" }
        Action    = "kms:*"
        Resource  = "*"
      },
      {
        Sid       = "AllowSesEncrypt"
        Effect    = "Allow"
        Principal = { Service = "ses.amazonaws.com" }
        Action    = ["kms:GenerateDataKey", "kms:Encrypt", "kms:DescribeKey"]
        Resource  = "*"
        Condition = {
          StringEquals = { "aws:SourceAccount" = var.account_id }
        }
      }
    ]
  })
}

resource "aws_kms_alias" "mail" {
  name          = "alias/${var.name}-inbound-mail"
  target_key_id = aws_kms_key.mail.key_id
}

resource "aws_s3_bucket" "mail" {
  bucket = local.bucket_name
  tags   = var.tags
}

resource "aws_s3_bucket_public_access_block" "mail" {
  bucket                  = aws_s3_bucket.mail.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "mail" {
  bucket = aws_s3_bucket.mail.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "mail" {
  bucket = aws_s3_bucket.mail.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.mail.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "mail" {
  bucket = aws_s3_bucket.mail.id

  rule {
    id     = "short-retention"
    status = "Enabled"

    filter {}

    expiration {
      days = var.retention_days
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}

data "aws_iam_policy_document" "bucket" {
  statement {
    sid    = "DenyInsecureTransport"
    effect = "Deny"

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    actions = ["s3:*"]
    resources = [
      aws_s3_bucket.mail.arn,
      "${aws_s3_bucket.mail.arn}/*",
    ]

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }

  statement {
    sid    = "AllowSesPuts"
    effect = "Allow"

    principals {
      type        = "Service"
      identifiers = ["ses.amazonaws.com"]
    }

    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.mail.arn}/${local.prefix}*"]

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [var.account_id]
    }
  }
}

resource "aws_s3_bucket_policy" "mail" {
  bucket = aws_s3_bucket.mail.id
  policy = data.aws_iam_policy_document.bucket.json
}

data "archive_file" "forward" {
  type        = "zip"
  source_file = "${path.module}/lambda/index.mjs"
  output_path = "${path.module}/lambda/forward.zip"
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "forward" {
  name               = "${var.name}-inbound-forward"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
  tags               = var.tags
}

data "aws_iam_policy_document" "forward" {
  statement {
    actions   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["arn:aws:logs:${var.region}:${var.account_id}:log-group:/aws/lambda/${var.name}-inbound-forward:*"]
  }

  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.mail.arn}/${local.prefix}*"]
  }

  statement {
    actions   = ["kms:Decrypt", "kms:DescribeKey"]
    resources = [aws_kms_key.mail.arn]
  }

  statement {
    actions   = ["ses:SendRawEmail"]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "forward" {
  name   = "${var.name}-inbound-forward"
  role   = aws_iam_role.forward.id
  policy = data.aws_iam_policy_document.forward.json
}

resource "aws_cloudwatch_log_group" "forward" {
  name              = "/aws/lambda/${var.name}-inbound-forward"
  retention_in_days = 14
  tags              = var.tags
}

resource "aws_lambda_function" "forward" {
  function_name    = "${var.name}-inbound-forward"
  role             = aws_iam_role.forward.arn
  handler          = "index.handler"
  runtime          = "nodejs22.x"
  filename         = data.archive_file.forward.output_path
  source_code_hash = data.archive_file.forward.output_base64sha256
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      MAIL_BUCKET  = aws_s3_bucket.mail.id
      MAIL_PREFIX  = local.prefix
      FORWARD_FROM = var.support_address
      FORWARD_TO   = var.forward_to
    }
  }

  depends_on = [aws_cloudwatch_log_group.forward]
  tags       = var.tags
}

resource "aws_ses_receipt_rule_set" "inbound" {
  rule_set_name = "${var.name}-inbound"
}

resource "aws_ses_active_receipt_rule_set" "inbound" {
  rule_set_name = aws_ses_receipt_rule_set.inbound.rule_set_name
}

resource "aws_lambda_permission" "ses" {
  statement_id   = "AllowSesInvoke"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.forward.function_name
  principal      = "ses.amazonaws.com"
  source_account = var.account_id
  source_arn     = "arn:aws:ses:${var.region}:${var.account_id}:receipt-rule-set/${aws_ses_receipt_rule_set.inbound.rule_set_name}:receipt-rule/support"
}

resource "aws_ses_receipt_rule" "support" {
  name          = "support"
  rule_set_name = aws_ses_receipt_rule_set.inbound.rule_set_name
  recipients    = [var.support_address]
  enabled       = true
  scan_enabled  = true
  tls_policy    = "Optional"

  s3_action {
    bucket_name       = aws_s3_bucket.mail.id
    object_key_prefix = local.prefix
    kms_key_arn       = aws_kms_key.mail.arn
    position          = 1
  }

  lambda_action {
    function_arn    = aws_lambda_function.forward.arn
    invocation_type = "Event"
    position        = 2
  }

  depends_on = [
    aws_s3_bucket_policy.mail,
    aws_lambda_permission.ses,
  ]
}

# Apex MX is created only after DNS approval. allow_overwrite stays false so an
# existing MX record makes apply fail instead of replacing it.
resource "aws_route53_record" "inbound_mx" {
  count           = var.dns_enabled && var.inbound_mx_enabled ? 1 : 0
  zone_id         = var.hosted_zone_id
  name            = var.domain_name
  type            = "MX"
  ttl             = 300
  records         = ["10 inbound-smtp.${var.region}.amazonaws.com"]
  allow_overwrite = false
}
