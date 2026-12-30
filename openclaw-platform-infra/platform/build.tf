# Builds the ARM64 image inside the account: aws codebuild start-build --project-name openclaw-image
resource "aws_s3_object" "image_context" {
  for_each    = fileset("${path.module}/../image", "*")
  bucket      = aws_s3_bucket.this["blueprints"].id
  key         = "build/image/${each.value}"
  source      = "${path.module}/../image/${each.value}"
  source_hash = filemd5("${path.module}/../image/${each.value}")
  depends_on  = [aws_s3_bucket_server_side_encryption_configuration.this]
}

resource "aws_cloudwatch_log_group" "build" {
  name              = "/openclaw/build"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.platform.arn
}

resource "aws_iam_role" "build" {
  name = "openclaw-image-build-role"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "codebuild.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "build" {
  name = "build"
  role = aws_iam_role.build.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "${aws_cloudwatch_log_group.build.arn}:*" },
      { Effect = "Allow", Action = ["s3:GetObject"], Resource = "${aws_s3_bucket.this["blueprints"].arn}/build/*" },
      { Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.this["blueprints"].arn },
      { Effect = "Allow", Action = ["kms:Decrypt", "kms:GenerateDataKey"], Resource = aws_kms_key.platform.arn },
      { Effect = "Allow", Action = ["ecr:GetAuthorizationToken"], Resource = "*" },
      { Effect = "Allow", Action = ["ecr:BatchCheckLayerAvailability", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart", "ecr:CompleteLayerUpload", "ecr:PutImage"], Resource = aws_ecr_repository.runtime.arn },
    ]
  })
}

resource "aws_codebuild_project" "image" {
  name          = "openclaw-image"
  service_role  = aws_iam_role.build.arn
  build_timeout = 40

  artifacts { type = "NO_ARTIFACTS" }

  environment {
    type            = "ARM_CONTAINER"
    compute_type    = "BUILD_GENERAL1_SMALL"
    image           = "aws/codebuild/amazonlinux-aarch64-standard:3.0"
    privileged_mode = true
  }

  logs_config {
    cloudwatch_logs { group_name = aws_cloudwatch_log_group.build.name }
  }

  source {
    type      = "NO_SOURCE"
    buildspec = <<-YAML
      version: 0.2
      phases:
        build:
          commands:
            - aws s3 cp --recursive s3://${aws_s3_bucket.this["blueprints"].id}/build/image/ image/
            - aws ecr get-login-password | docker login --username AWS --password-stdin ${local.account}.dkr.ecr.${local.region}.amazonaws.com
            - docker build -t ${aws_ecr_repository.runtime.repository_url}:${var.image_tag} image
            - docker push ${aws_ecr_repository.runtime.repository_url}:${var.image_tag}
    YAML
  }
}
