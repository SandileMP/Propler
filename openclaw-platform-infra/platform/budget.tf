# Bedrock model charges are not covered by resource tags, and third-party models can
# bill through AWS Marketplace, so a second account-wide budget is the backstop.
resource "aws_budgets_budget" "this" {
  for_each     = { platform = true, account = false }
  name         = "openclaw-${each.key}-monthly"
  budget_type  = "COST"
  limit_amount = tostring(var.monthly_budget_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  dynamic "cost_filter" {
    for_each = each.value ? [1] : []
    content {
      name   = "TagKeyValue"
      values = ["user:Project$openclaw-platform"]
    }
  }

  dynamic "notification" {
    for_each = [50, 80]
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = "ACTUAL"
      subscriber_email_addresses = [var.alert_email]
    }
  }
}
