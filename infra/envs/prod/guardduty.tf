data "aws_iam_policy_document" "guardduty_malware" {
  count = var.enable_guardduty_malware ? 1 : 0

  statement {
    sid = "AllowManagedRuleToSendS3EventsToGuardDuty"
    actions = [
      "events:PutRule",
      "events:DeleteRule",
      "events:PutTargets",
      "events:RemoveTargets",
    ]
    resources = ["arn:aws:events:${var.region}:${var.account_id}:rule/DO-NOT-DELETE-AmazonGuardDutyMalwareProtectionS3*"]
  }

  statement {
    sid = "AllowGuardDutyToMonitorEventBridgeManagedRule"
    actions = [
      "events:DescribeRule",
      "events:ListTargetsByRule",
    ]
    resources = ["arn:aws:events:${var.region}:${var.account_id}:rule/DO-NOT-DELETE-AmazonGuardDutyMalwareProtectionS3*"]
  }

  statement {
    sid = "AllowPostScanTag"
    actions = [
      "s3:PutObjectTagging",
      "s3:GetObjectTagging",
      "s3:PutObjectVersionTagging",
      "s3:GetObjectVersionTagging",
    ]
    resources = ["${module.documents.bucket_arn}/*"]
  }

  statement {
    sid = "AllowEnableS3EventBridgeEvents"
    actions = [
      "s3:PutBucketNotification",
      "s3:GetBucketNotification",
    ]
    resources = [module.documents.bucket_arn]
  }

  statement {
    sid = "AllowPutValidationObject"
    actions = ["s3:PutObject"]
    resources = ["${module.documents.bucket_arn}/malware-protection-resource-validation-object"]
  }

  statement {
    sid = "AllowCheckBucketOwnership"
    actions = ["s3:ListBucket"]
    resources = [module.documents.bucket_arn]
  }

  statement {
    sid = "AllowMalwareScan"
    actions = [
      "s3:GetObject",
      "s3:GetObjectVersion",
    ]
    resources = ["${module.documents.bucket_arn}/*"]
  }

  statement {
    sid = "AllowDecryptForMalwareScan"
    actions = [
      "kms:GenerateDataKey",
      "kms:Decrypt",
    ]
    resources = [module.kms.key_arn]
  }
}

resource "aws_iam_role_policy" "guardduty_malware" {
  count  = var.enable_guardduty_malware ? 1 : 0
  name   = "${local.name}-guardduty-malware"
  role   = aws_iam_role.guardduty_malware[0].id
  policy = data.aws_iam_policy_document.guardduty_malware[0].json
}
