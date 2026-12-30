locals {
  services = toset(["hq", "builder"])
  ecs_trust = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
      Condition = { StringEquals = { "aws:SourceAccount" = local.account } }
    }]
  })
}

resource "aws_iam_role" "execution" {
  name               = "openclaw-ecs-execution-role"
  assume_role_policy = local.ecs_trust
}

resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "execution" {
  name = "secrets"
  role = aws_iam_role.execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ssm:GetParameters"], Resource = "${local.ssm}/*" },
      { Effect = "Allow", Action = ["kms:Decrypt"], Resource = aws_kms_key.platform.arn },
    ]
  })
}

# One task role per service. Only the builder role may assume the deploy role.
resource "aws_iam_role" "task" {
  for_each           = local.services
  name               = each.key == "hq" ? "openclaw-tenant-propler-task-role" : "openclaw-tenant-propler-builder-task-role"
  assume_role_policy = local.ecs_trust
}

resource "aws_iam_role_policy" "task" {
  for_each = local.services
  name     = "runtime"
  role     = aws_iam_role.task[each.key].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat([
      {
        Sid    = "Bedrock"
        Effect = "Allow"
        Action = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
        Resource = [
          "arn:aws:bedrock:*::foundation-model/*",
          "arn:aws:bedrock:::foundation-model/*",
          "arn:aws:bedrock:${local.region}:${local.account}:inference-profile/global.*",
        ]
      },
      { Sid = "BedrockList", Effect = "Allow", Action = ["bedrock:ListFoundationModels", "bedrock:ListInferenceProfiles", "bedrock:GetInferenceProfile"], Resource = "*" },
      {
        Sid       = "OwnVolume"
        Effect    = "Allow"
        Action    = ["elasticfilesystem:ClientMount", "elasticfilesystem:ClientWrite"]
        Resource  = aws_efs_file_system.this.arn
        Condition = { StringEquals = { "elasticfilesystem:AccessPointArn" = [for k in(each.key == "hq" ? ["hq", "shared", "tailscale"] : ["builder"]) : aws_efs_access_point.this[k].arn] } }
      },
      {
        Sid       = "TenantRecord"
        Effect    = "Allow"
        Action    = ["dynamodb:GetItem", "dynamodb:Query", "dynamodb:UpdateItem"]
        Resource  = aws_dynamodb_table.tenants.arn
        Condition = { "ForAllValues:StringEquals" = { "dynamodb:LeadingKeys" = [local.tenant] } }
      },
      { Sid = "Blueprints", Effect = "Allow", Action = ["s3:GetObject"], Resource = "${aws_s3_bucket.this["blueprints"].arn}/${local.tenant}/*" },
      { Sid = "BlueprintList", Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.this["blueprints"].arn },
      { Sid = "Backups", Effect = "Allow", Action = ["s3:PutObject"], Resource = "${aws_s3_bucket.this["backups"].arn}/${local.tenant}/*" },
      { Sid = "BackupList", Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.this["backups"].arn, Condition = { StringLike = { "s3:prefix" = ["${local.tenant}/*"] } } },
      { Sid = "Key", Effect = "Allow", Action = ["kms:Decrypt", "kms:GenerateDataKey"], Resource = aws_kms_key.platform.arn },
      { Sid = "EcsExec", Effect = "Allow", Action = ["ssmmessages:CreateControlChannel", "ssmmessages:CreateDataChannel", "ssmmessages:OpenControlChannel", "ssmmessages:OpenDataChannel"], Resource = "*" },
      { Sid = "Assume", Effect = "Allow", Action = ["sts:AssumeRole"], Resource = each.key == "hq" ? [aws_iam_role.readonly_ops.arn] : [aws_iam_role.deploy.arn, aws_iam_role.readonly_ops.arn] },
      ],
      # The builder reads DECISIONS.md but cannot write it.
      each.key == "builder" ? [{
        Sid       = "SharedReadOnly"
        Effect    = "Allow"
        Action    = ["elasticfilesystem:ClientMount"]
        Resource  = aws_efs_file_system.this.arn
        Condition = { StringEquals = { "elasticfilesystem:AccessPointArn" = [aws_efs_access_point.this["shared"].arn] } }
      }] : [],
    )
  })
}

resource "aws_iam_role" "readonly_ops" {
  name = "propler-readonly-ops-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { AWS = "arn:aws:iam::${local.account}:root" }
      Action    = "sts:AssumeRole"
      Condition = { ArnEquals = { "aws:PrincipalArn" = [
        "arn:aws:iam::${local.account}:role/openclaw-tenant-propler-task-role",
        "arn:aws:iam::${local.account}:role/openclaw-tenant-propler-builder-task-role",
      ] } }
    }]
  })
}

resource "aws_iam_role_policy" "readonly_ops" {
  name = "readonly"
  role = aws_iam_role.readonly_ops.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["route53:GetHostedZone", "route53:ListResourceRecordSets"], Resource = "arn:aws:route53:::hostedzone/Z02532392YFN75YFXXBW2" },
      { Effect = "Allow", Action = ["ses:GetEmailIdentity"], Resource = "arn:aws:ses:${local.region}:${local.account}:identity/propler.co.za" },
      { Effect = "Allow", Action = ["cloudfront:GetDistribution", "cloudfront:GetDistributionConfig", "cloudfront:ListInvalidations"], Resource = "arn:aws:cloudfront::${local.account}:distribution/ELC0FG2QJOGWV" },
      { Effect = "Allow", Action = ["sns:GetTopicAttributes", "sns:ListSubscriptionsByTopic"], Resource = "arn:aws:sns:${local.region}:${local.account}:propler-*" },
      { Effect = "Allow", Action = ["cloudwatch:DescribeAlarms"], Resource = "*" },
    ]
  })
}

resource "aws_iam_role" "deploy" {
  name = "propler-web-builder-deploy-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { AWS = "arn:aws:iam::${local.account}:root" }
      Action    = "sts:AssumeRole"
      Condition = { ArnEquals = { "aws:PrincipalArn" = "arn:aws:iam::${local.account}:role/openclaw-tenant-propler-builder-task-role" } }
    }]
  })
}

# Ships code and reads configuration. No IAM writes: changes to Propler's roles
# need the operator, because writing them would let this role grant itself anything.
# No access to KYC document objects, table items or secret values.
resource "aws_iam_role_policy" "deploy" {
  name = "propler-deploy"
  role = aws_iam_role.deploy.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["lambda:Get*", "lambda:List*", "lambda:UpdateFunctionCode", "lambda:UpdateFunctionConfiguration", "lambda:PublishVersion"], Resource = ["arn:aws:lambda:${local.region}:${local.account}:function:propler-prod-*", "arn:aws:lambda:${local.region}:${local.account}:function:propler-waitlist"] },
      { Effect = "Allow", Action = ["dynamodb:Describe*", "dynamodb:ListTagsOfResource"], Resource = ["arn:aws:dynamodb:${local.region}:${local.account}:table/propler-prod", "arn:aws:dynamodb:${local.region}:${local.account}:table/propler-prod-open-next-cache"] },
      { Effect = "Allow", Action = ["s3:ListBucket", "s3:GetBucket*", "s3:GetEncryptionConfiguration", "s3:GetLifecycleConfiguration"], Resource = ["arn:aws:s3:::propler-prod-assets-${local.account}", "arn:aws:s3:::propler-prod-open-next-cache-${local.account}", "arn:aws:s3:::propler-prod-documents-${local.account}"] },
      { Effect = "Allow", Action = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], Resource = ["arn:aws:s3:::propler-prod-assets-${local.account}/*", "arn:aws:s3:::propler-prod-open-next-cache-${local.account}/*"] },
      { Effect = "Allow", Action = ["cloudfront:Get*", "cloudfront:CreateInvalidation", "cloudfront:ListInvalidations"], Resource = "arn:aws:cloudfront::${local.account}:distribution/ELC0FG2QJOGWV" },
      { Effect = "Allow", Action = ["route53:GetHostedZone", "route53:ListResourceRecordSets", "route53:ChangeResourceRecordSets"], Resource = "arn:aws:route53:::hostedzone/Z02532392YFN75YFXXBW2" },
      { Effect = "Allow", Action = ["kms:DescribeKey", "kms:Decrypt", "kms:GenerateDataKey"], Resource = "arn:aws:kms:${local.region}:${local.account}:key/ef7d8d7f-8a38-4042-a62b-e480a8b6187f" },
      { Effect = "Allow", Action = ["secretsmanager:DescribeSecret"], Resource = "arn:aws:secretsmanager:${local.region}:${local.account}:secret:propler-prod/app-*" },
      { Effect = "Allow", Action = ["ses:GetEmailIdentity"], Resource = "arn:aws:ses:${local.region}:${local.account}:identity/propler.co.za" },
      { Effect = "Allow", Action = ["events:DescribeRule", "events:ListTargetsByRule"], Resource = "arn:aws:events:${local.region}:${local.account}:rule/propler-prod-*" },
      { Effect = "Allow", Action = ["sqs:GetQueueAttributes", "sqs:GetQueueUrl"], Resource = "arn:aws:sqs:${local.region}:${local.account}:propler-prod-*" },
      { Effect = "Allow", Action = ["sns:GetTopicAttributes", "sns:ListSubscriptionsByTopic"], Resource = "arn:aws:sns:${local.region}:${local.account}:propler-*" },
      { Effect = "Allow", Action = ["cloudwatch:DescribeAlarms"], Resource = "*" },
      { Effect = "Deny", Action = ["ses:*", "workmail:*"], Resource = "*", Condition = { StringEquals = { "aws:RequestedRegion" = "eu-west-1" } } },
    ]
  })
}
