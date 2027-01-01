resource "aws_efs_file_system" "this" {
  encrypted       = true
  kms_key_id      = aws_kms_key.platform.arn
  throughput_mode = "elastic"
  tags            = { Name = "openclaw-platform-efs" }
  lifecycle { prevent_destroy = true }
}

resource "aws_efs_mount_target" "this" {
  count           = 2
  file_system_id  = aws_efs_file_system.this.id
  subnet_id       = aws_subnet.public[count.index].id
  security_groups = [aws_security_group.efs.id]
}

resource "aws_efs_file_system_policy" "this" {
  file_system_id = aws_efs_file_system.this.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Deny"
      Principal = { AWS = "*" }
      Action    = "*"
      Resource  = aws_efs_file_system.this.arn
      Condition = { Bool = { "aws:SecureTransport" = "false" } }
    }]
  })
}

# Separate access points so agents cannot read Tailscale state or each service's files.
resource "aws_efs_access_point" "this" {
  for_each       = toset(["hq", "builder", "shared", "tailscale"])
  file_system_id = aws_efs_file_system.this.id
  posix_user {
    uid = 1000
    gid = 1000
  }
  root_directory {
    path = "/tenants/${local.tenant}/${each.key}"
    creation_info {
      owner_uid   = 1000
      owner_gid   = 1000
      permissions = "0700"
    }
  }
  tags = { Name = "${local.tenant}-${each.key}" }
}

resource "aws_backup_vault" "this" {
  name        = "openclaw-platform"
  kms_key_arn = aws_kms_key.platform.arn
}

resource "aws_backup_plan" "this" {
  name = "openclaw-efs-daily"
  rule {
    rule_name         = "daily"
    target_vault_name = aws_backup_vault.this.name
    schedule          = "cron(17 1 * * ? *)"
    lifecycle { delete_after = 14 }
  }
}

resource "aws_iam_role" "backup" {
  name = "openclaw-backup-role"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "backup.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy_attachment" "backup" {
  for_each   = toset(["AWSBackupServiceRolePolicyForBackup", "AWSBackupServiceRolePolicyForRestores"])
  role       = aws_iam_role.backup.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/${each.key}"
}

resource "aws_backup_selection" "efs" {
  name         = "efs"
  plan_id      = aws_backup_plan.this.id
  iam_role_arn = aws_iam_role.backup.arn
  resources    = [aws_efs_file_system.this.arn, aws_ebs_volume.data.arn, aws_ebs_volume.assistant.arn]
}

resource "aws_dynamodb_table" "tenants" {
  name         = "openclaw-tenants"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "tenant_id"
  attribute {
    name = "tenant_id"
    type = "S"
  }
  point_in_time_recovery { enabled = true }
  server_side_encryption {
    enabled     = true
    kms_key_arn = aws_kms_key.platform.arn
  }
  deletion_protection_enabled = true
}

resource "aws_dynamodb_table_item" "propler" {
  table_name = aws_dynamodb_table.tenants.name
  hash_key   = aws_dynamodb_table.tenants.hash_key
  item = jsonencode({
    tenant_id            = { S = local.tenant }
    agents               = { L = [for a in ["company-reg", "pm", "web-builder", "marketing", "seo"] : { S = a }] }
    models               = { M = {} }
    monthly_token_budget = { N = "0" }
    mcp_servers          = { L = [] }
  })
  lifecycle { ignore_changes = [item] }
}

resource "aws_s3_bucket" "this" {
  for_each = toset(["blueprints", "backups"])
  bucket   = "openclaw-${each.key}-${local.account}"
}

resource "aws_s3_bucket_public_access_block" "this" {
  for_each                = aws_s3_bucket.this
  bucket                  = each.value.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "this" {
  for_each = aws_s3_bucket.this
  bucket   = each.value.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "this" {
  for_each = aws_s3_bucket.this
  bucket   = each.value.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.platform.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_object" "blueprints" {
  for_each = merge(
    { for f in fileset("${path.module}/../blueprints", "**") : f => "${path.module}/../blueprints/${f}" },
    { for f in fileset("${path.module}/../config", "*.json") : f => "${path.module}/../config/${f}" },
  )
  bucket      = aws_s3_bucket.this["blueprints"].id
  key         = "${local.tenant}/v1/${each.key}"
  source      = each.value
  source_hash = filemd5(each.value)
  depends_on  = [aws_s3_bucket_server_side_encryption_configuration.this]
}

resource "aws_ecr_repository" "runtime" {
  name                 = "openclaw-runtime"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration { scan_on_push = true }
  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = aws_kms_key.platform.arn
  }
}

resource "aws_ecr_lifecycle_policy" "runtime" {
  repository = aws_ecr_repository.runtime.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the last 20 images"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 20 }
      action       = { type = "expire" }
    }]
  })
}
