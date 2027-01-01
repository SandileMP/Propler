# Chat IDs live in SSM so that an apply from a fresh checkout cannot reset who may talk to the bots.
data "aws_ssm_parameters_by_path" "settings" {
  path = "/openclaw/tenants/propler/settings"
}

locals {
  settings_path     = "/openclaw/tenants/propler/settings"
  settings          = zipmap(data.aws_ssm_parameters_by_path.settings.names, nonsensitive(data.aws_ssm_parameters_by_path.settings.values))
  owner_telegram_id = lookup(local.settings, "/openclaw/tenants/propler/settings/owner_telegram_id", "")
  google_enabled    = lookup(local.settings, "/openclaw/tenants/propler/settings/google_enabled", "") == "true"
}
