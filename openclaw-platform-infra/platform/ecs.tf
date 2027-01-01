resource "aws_ecs_cluster" "this" {
  name = "openclaw-platform"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_cloudwatch_log_group" "this" {
  for_each          = local.services
  name              = "/openclaw/${local.tenant}/${each.key}"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.platform.arn
}

locals {
  image = "${aws_ecr_repository.runtime.repository_url}:${var.image_tag}"
  secrets = {
    hq = concat(
      ["OPENCLAW_GATEWAY_TOKEN", "TELEGRAM_BOT_TOKEN_LEAD", "TELEGRAM_BOT_TOKEN_ASSISTANT", "COMPUTER_SSH_KEY"],
      local.google_enabled ? ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN"] : [],
    )
    builder = ["OPENCLAW_GATEWAY_TOKEN", "GITHUB_TOKEN", "TELEGRAM_BOT_TOKEN_DEV"]
  }
  size = { hq = var.hq_size, builder = var.builder_size }
  volumes = {
    hq      = concat(["hq", "shared"], var.enable_tailscale ? ["tailscale"] : [])
    builder = ["builder", "shared"]
  }
  common_env = {
    for s in local.services : s => [for k, v in {
      AWS_REGION        = local.region
      SERVICE_ROLE      = s
      TENANT_ID         = local.tenant
      BLUEPRINT_BUCKET  = aws_s3_bucket.this["blueprints"].id
      BACKUP_BUCKET     = aws_s3_bucket.this["backups"].id
      TENANT_TABLE      = aws_dynamodb_table.tenants.name
      OWNER_TELEGRAM_ID = local.owner_telegram_id
      COMPUTER_HOST_KEY = local.settings["${local.settings_path}/computer_host_key"]
      CONTROL_UI_ORIGIN = "https://openclaw-propler.${var.tailnet_domain}"
      READONLY_ROLE_ARN = aws_iam_role.readonly_ops.arn
      DEPLOY_ROLE_ARN   = s == "builder" ? aws_iam_role.deploy.arn : ""
    } : { name = k, value = v }]
  }
  log = { for s in local.services : s => {
    logDriver = "awslogs"
    options = {
      awslogs-group         = aws_cloudwatch_log_group.this[s].name
      awslogs-region        = local.region
      awslogs-stream-prefix = s
    }
  } }

  openclaw = { for s in local.services : s => {
    name      = "openclaw"
    image     = local.image
    essential = true
    # Wrapped in a shell so the upstream entrypoint skips its "doctor" repair pass,
    # which did not finish on EFS. Fresh state needs no repair; run it by hand on upgrades.
    command          = s == "builder" ? ["sh", "-c", "exec node /app/openclaw.mjs gateway"] : ["node", "openclaw.mjs", "gateway"]
    environment      = local.common_env[s]
    secrets          = [for n in local.secrets[s] : { name = n, valueFrom = "${local.ssm}/${s}/${n}" }]
    linuxParameters  = { initProcessEnabled = true }
    extraHosts       = s == "hq" ? [{ hostname = "computer", ipAddress = aws_instance.assistant.private_ip }] : []
    logConfiguration = local.log[s]
    mountPoints = [
      { sourceVolume = s, containerPath = "/home/node/.openclaw", readOnly = false },
      { sourceVolume = "shared", containerPath = "/home/node/.openclaw/shared", readOnly = s == "builder" },
    ]
    healthCheck = {
      command     = ["CMD-SHELL", "node -e \"fetch('http://127.0.0.1:18789/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))\""]
      interval    = 60
      retries     = 10
      startPeriod = 300
      timeout     = 10
    }
  } }

  backup = { for s in local.services : s => {
    name             = "backup"
    image            = local.image
    essential        = false
    entryPoint       = ["/usr/local/bin/openclaw-backup"]
    command          = []
    environment      = local.common_env[s]
    logConfiguration = local.log[s]
    dependsOn        = [{ containerName = "openclaw", condition = "HEALTHY" }]
    mountPoints = [
      { sourceVolume = s, containerPath = "/home/node/.openclaw", readOnly = true },
      { sourceVolume = "shared", containerPath = "/home/node/.openclaw/shared", readOnly = true },
    ]
  } }

  tailscale = {
    name       = "tailscale"
    image      = "tailscale/tailscale:v1.106.6@sha256:b6f00ab1c0a8423591e587847c58ac21f64c043fc644a161a7f85791dbd94f45"
    essential  = false
    entryPoint = ["/bin/sh", "-c"]
    command    = ["printf '%s' \"$SERVE_JSON\" > /tmp/serve.json && exec /usr/local/bin/containerboot"]
    environment = [
      { name = "TS_USERSPACE", value = "true" },
      { name = "TS_HOSTNAME", value = "openclaw-propler" },
      { name = "TS_STATE_DIR", value = "/var/lib/tailscale" },
      { name = "TS_SERVE_CONFIG", value = "/tmp/serve.json" },
      { name = "SERVE_JSON", value = jsonencode({
        TCP = { "443" = { HTTPS = true } }
        Web = { "$${TS_CERT_DOMAIN}:443" = { Handlers = { "/" = { Proxy = "http://127.0.0.1:18789" } } } }
      }) },
    ]
    secrets          = [{ name = "TS_AUTHKEY", valueFrom = "${local.ssm}/hq/TS_AUTHKEY" }]
    mountPoints      = [{ sourceVolume = "tailscale", containerPath = "/var/lib/tailscale", readOnly = false }]
    logConfiguration = local.log["hq"]
  }
}

resource "aws_ecs_task_definition" "this" {
  for_each                 = local.services
  family                   = each.key == "hq" ? "openclaw-tenant-propler" : "openclaw-tenant-propler-builder"
  requires_compatibilities = [each.key == "hq" ? "EC2" : "FARGATE"]
  network_mode             = each.key == "hq" ? "bridge" : "awsvpc"
  cpu                      = local.size[each.key].cpu
  memory                   = local.size[each.key].memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task[each.key].arn
  runtime_platform {
    cpu_architecture        = "ARM64"
    operating_system_family = "LINUX"
  }
  dynamic "ephemeral_storage" {
    for_each = each.key == "builder" ? [1] : []
    content { size_in_gib = 40 }
  }

  container_definitions = jsonencode(concat(
    [local.openclaw[each.key], local.backup[each.key]],
    [for t in [local.tailscale] : t if each.key == "hq" && var.enable_tailscale],
  ))

  # hq uses folders on the server's own disk; builder still uses EFS.
  dynamic "volume" {
    for_each = each.key == "hq" ? local.volumes["hq"] : []
    content {
      name      = volume.value
      host_path = "/data/${volume.value}"
    }
  }

  dynamic "volume" {
    for_each = each.key == "builder" ? local.volumes["builder"] : []
    content {
      name = volume.value
      efs_volume_configuration {
        file_system_id     = aws_efs_file_system.this.id
        transit_encryption = "ENABLED"
        authorization_config {
          access_point_id = aws_efs_access_point.this[volume.value].id
          iam             = "ENABLED"
        }
      }
    }
  }
}

resource "aws_ecs_service" "this" {
  for_each               = local.services
  name                   = "openclaw-${local.tenant}-${each.key}"
  cluster                = aws_ecs_cluster.this.id
  task_definition        = aws_ecs_task_definition.this[each.key].arn
  desired_count          = each.key == "hq" ? var.hq_desired_count : var.builder_desired_count
  launch_type            = each.key == "hq" ? "EC2" : "FARGATE"
  platform_version       = each.key == "hq" ? null : "1.4.0"
  enable_execute_command = true
  propagate_tags         = "SERVICE"

  # Never run two gateways against one state volume.
  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 100

  deployment_circuit_breaker {
    enable   = true
    rollback = false
  }

  dynamic "network_configuration" {
    for_each = each.key == "builder" ? [1] : []
    content {
      subnets          = aws_subnet.public[*].id
      security_groups  = [aws_security_group.task.id]
      assign_public_ip = true
    }
  }

  depends_on = [aws_volume_attachment.data, aws_efs_mount_target.this, aws_iam_role_policy.task, aws_iam_role_policy.execution]
}
