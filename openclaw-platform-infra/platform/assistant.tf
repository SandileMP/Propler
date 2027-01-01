# The agents' computer: a separate server where their shell, files and browser run. It holds no secrets
# and no AWS credentials. Only the main server can reach it, on the SSH port.
# Resources keep their first name, "assistant", so the server and its disk are not replaced.
resource "aws_ecs_cluster" "assistant" {
  name = "openclaw-assistant"
}

resource "aws_cloudwatch_log_group" "assistant" {
  name              = "/openclaw/${local.tenant}/assistant"
  retention_in_days = 30
  kms_key_id        = aws_kms_key.platform.arn
}

resource "aws_security_group" "assistant" {
  name        = "openclaw-assistant"
  description = "Assistant server: outbound only"
  vpc_id      = aws_vpc.this.id
}

resource "aws_vpc_security_group_egress_rule" "assistant" {
  security_group_id = aws_security_group.assistant.id
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_ingress_rule" "computer_ssh" {
  security_group_id            = aws_security_group.assistant.id
  referenced_security_group_id = aws_security_group.task.id
  ip_protocol                  = "tcp"
  from_port                    = 2222
  to_port                      = 2222
}

# Used by ECS to start the container. It can read no secrets.
resource "aws_iam_role" "assistant_execution" {
  name               = "openclaw-assistant-execution-role"
  assume_role_policy = local.ecs_trust
}

resource "aws_iam_role_policy" "assistant_execution" {
  name = "start"
  role = aws_iam_role.assistant_execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ecr:GetAuthorizationToken"], Resource = "*" },
      { Effect = "Allow", Action = ["ecr:BatchCheckLayerAvailability", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"], Resource = aws_ecr_repository.runtime.arn },
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "${aws_cloudwatch_log_group.assistant.arn}:*" },
    ]
  })
}

# The server itself may only join its own cluster. It has no Session Manager access.
resource "aws_iam_role" "assistant_host" {
  name = "openclaw-assistant-host-role"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "ec2.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "assistant_host" {
  name = "ecs-agent"
  role = aws_iam_role.assistant_host.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ecs:DiscoverPollEndpoint"], Resource = "*" },
      { Effect = "Allow", Action = ["ecs:RegisterContainerInstance", "ecs:DeregisterContainerInstance", "ecs:SubmitContainerStateChange", "ecs:SubmitTaskStateChange", "ecs:SubmitAttachmentStateChanges"], Resource = aws_ecs_cluster.assistant.arn },
      { Effect = "Allow", Action = ["ecs:Poll", "ecs:StartTelemetrySession", "ecs:UpdateContainerInstancesState"], Resource = "*", Condition = { ArnEquals = { "ecs:cluster" = aws_ecs_cluster.assistant.arn } } },
    ]
  })
}

resource "aws_iam_instance_profile" "assistant" {
  name = "openclaw-assistant-host"
  role = aws_iam_role.assistant_host.name
}

resource "aws_ebs_volume" "assistant" {
  availability_zone = aws_subnet.public[0].availability_zone
  size              = 30
  type              = "gp3"
  encrypted         = true
  kms_key_id        = aws_kms_key.platform.arn
  tags              = { Name = "openclaw-assistant-data" }
  lifecycle { prevent_destroy = true }
}

resource "aws_instance" "assistant" {
  ami                         = data.aws_ssm_parameter.ecs_ami.value
  instance_type               = var.host_instance_type
  subnet_id                   = aws_subnet.public[0].id
  vpc_security_group_ids      = [aws_security_group.assistant.id]
  iam_instance_profile        = aws_iam_instance_profile.assistant.name
  associate_public_ip_address = true

  # The assistant can run any program, so a busy one slows down instead of adding to the bill.
  credit_specification { cpu_credits = "standard" }

  # One hop stops containers from borrowing the server's own role.
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    encrypted   = true
    kms_key_id  = aws_kms_key.platform.arn
    volume_type = "gp3"
  }

  # Mounts the data disk, makes the keys that join the two containers, adds swap, joins the cluster.
  user_data = <<-SH
    #!/bin/bash
    set -euo pipefail
    dev=/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${replace(aws_ebs_volume.assistant.id, "-", "")}
    for i in $(seq 1 60); do [ -e "$dev" ] && break; sleep 5; done
    blkid "$dev" || mkfs.xfs "$dev"
    mkdir -p /data
    echo "UUID=$(blkid -s UUID -o value "$dev") /data xfs defaults,nofail 0 2" >> /etc/fstab
    mount /data
    install -d -m 0700 -o 1000 -g 1000 /data/gateway /data/keys-gateway
    install -d -m 0700 -o 2000 -g 2000 /data/computer
    install -d -m 0755 /data/keys-computer
    if [ ! -f /data/keys-gateway/known_hosts ]; then
      rm -f /data/keys-gateway/* /data/keys-computer/*
      ssh-keygen -qt ed25519 -N '' -C assistant-gateway -f /data/keys-gateway/client
      ssh-keygen -qt ed25519 -N '' -C assistant-computer -f /data/keys-computer/host_key
      cp /data/keys-gateway/client.pub /data/keys-computer/authorized_keys
      echo "[computer]:2222 $(cut -d' ' -f1,2 /data/keys-computer/host_key.pub)" > /data/keys-gateway/known_hosts
      chown 1000:1000 /data/keys-gateway/*
    fi
    dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab
    printf 'ECS_CLUSTER=${aws_ecs_cluster.assistant.name}\nECS_ENABLE_TASK_IAM_ROLE=true\nECS_ENABLE_AWSLOGS_EXECUTIONROLE_OVERRIDE=true\n' >> /etc/ecs/ecs.config
  SH

  tags = { Name = "openclaw-assistant" }

  lifecycle { ignore_changes = [ami] }

  depends_on = [aws_iam_role_policy.assistant_host]
}

resource "aws_volume_attachment" "assistant" {
  device_name = "/dev/sdf"
  volume_id   = aws_ebs_volume.assistant.id
  instance_id = aws_instance.assistant.id
}

# No task role, no secrets.
resource "aws_ecs_task_definition" "assistant_computer" {
  family                   = "openclaw-assistant-computer"
  requires_compatibilities = ["EC2"]
  network_mode             = "bridge"
  execution_role_arn       = aws_iam_role.assistant_execution.arn
  container_definitions = jsonencode([{
    name                  = "computer"
    image                 = "${local.image}-computer"
    essential             = true
    memoryReservation     = 1024
    memory                = 3072
    portMappings          = [{ containerPort = 2222, hostPort = 2222, protocol = "tcp" }]
    dockerSecurityOptions = ["no-new-privileges"]
    environment           = [{ name = "GATEWAY_PUBLIC_KEY", value = local.settings["${local.settings_path}/computer_client_public_key"] }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.assistant.name
        awslogs-region        = local.region
        awslogs-stream-prefix = "computer"
      }
    }
    mountPoints = [
      { sourceVolume = "home", containerPath = "/home/bot", readOnly = false },
      { sourceVolume = "keys", containerPath = "/run/keys", readOnly = true },
    ]
  }])
  volume {
    name      = "home"
    host_path = "/data/computer"
  }
  volume {
    name      = "keys"
    host_path = "/data/keys-computer"
  }
}

resource "aws_ecs_service" "assistant" {
  for_each        = { computer = aws_ecs_task_definition.assistant_computer.arn }
  name            = "openclaw-assistant-${each.key}"
  cluster         = aws_ecs_cluster.assistant.id
  task_definition = each.value
  desired_count   = 1
  launch_type     = "EC2"
  propagate_tags  = "SERVICE"

  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 100
  deployment_circuit_breaker {
    enable   = true
    rollback = false
  }

  depends_on = [aws_volume_attachment.assistant, aws_iam_role_policy.assistant_execution]
}
