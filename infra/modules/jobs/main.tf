resource "aws_cloudwatch_event_connection" "reminders" {
  name               = "${var.name}-reminders"
  authorization_type = "API_KEY"

  auth_parameters {
    api_key {
      key   = "x-reminder-secret"
      value = var.reminder_secret
    }
  }
}

resource "aws_cloudwatch_event_api_destination" "reminders" {
  name                             = "${var.name}-reminders"
  invocation_endpoint              = "${var.site_origin}/api/internal/reminders"
  http_method                      = "POST"
  invocation_rate_limit_per_second = 1
  connection_arn                   = aws_cloudwatch_event_connection.reminders.arn
}

data "aws_iam_policy_document" "scheduler_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "scheduler" {
  name               = "${var.name}-reminder-scheduler"
  assume_role_policy = data.aws_iam_policy_document.scheduler_assume.json
  tags               = var.tags
}

data "aws_iam_policy_document" "scheduler" {
  statement {
    actions   = ["events:InvokeApiDestination"]
    resources = [aws_cloudwatch_event_api_destination.reminders.arn]
  }
}

resource "aws_iam_role_policy" "scheduler" {
  name   = "${var.name}-reminder-scheduler"
  role   = aws_iam_role.scheduler.id
  policy = data.aws_iam_policy_document.scheduler.json
}

resource "aws_scheduler_schedule" "reminders" {
  name                         = "${var.name}-reminders"
  schedule_expression          = "cron(0 6 * * ? *)"
  schedule_expression_timezone = "Africa/Johannesburg"
  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_cloudwatch_event_api_destination.reminders.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({})
  }
}
