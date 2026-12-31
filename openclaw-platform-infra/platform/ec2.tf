# The main service runs on one small server because OpenClaw needs a local disk.
data "aws_ssm_parameter" "ecs_ami" {
  name = "/aws/service/ecs/optimized-ami/amazon-linux-2023/arm64/recommended/image_id"
}

resource "aws_ebs_volume" "data" {
  availability_zone = aws_subnet.public[0].availability_zone
  size              = 30
  type              = "gp3"
  encrypted         = true
  kms_key_id        = aws_kms_key.platform.arn
  tags              = { Name = "openclaw-hq-data" }
  lifecycle { prevent_destroy = true }
}

resource "aws_iam_role" "host" {
  name = "openclaw-ecs-host-role"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "ec2.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy_attachment" "host" {
  for_each = toset([
    "arn:aws:iam::aws:policy/service-role/AmazonEC2ContainerServiceforEC2Role",
    "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
  ])
  role       = aws_iam_role.host.name
  policy_arn = each.key
}

resource "aws_iam_instance_profile" "host" {
  name = "openclaw-ecs-host"
  role = aws_iam_role.host.name
}

resource "aws_instance" "host" {
  ami                         = data.aws_ssm_parameter.ecs_ami.value
  instance_type               = var.host_instance_type
  subnet_id                   = aws_subnet.public[0].id
  vpc_security_group_ids      = [aws_security_group.task.id]
  iam_instance_profile        = aws_iam_instance_profile.host.name
  associate_public_ip_address = true

  # One hop stops bridge-mode containers from borrowing the server's own role.
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    encrypted   = true
    kms_key_id  = aws_kms_key.platform.arn
    volume_type = "gp3"
  }

  # The server joins the cluster only after the data disk is mounted.
  user_data = <<-SH
    #!/bin/bash
    set -euo pipefail
    dev=/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${replace(aws_ebs_volume.data.id, "-", "")}
    for i in $(seq 1 60); do [ -e "$dev" ] && break; sleep 5; done
    blkid "$dev" || mkfs.xfs "$dev"
    mkdir -p /data
    echo "UUID=$(blkid -s UUID -o value "$dev") /data xfs defaults,nofail 0 2" >> /etc/fstab
    mount /data
    install -d -m 0700 -o 1000 -g 1000 /data/hq /data/shared
    printf 'ECS_CLUSTER=openclaw-platform\nECS_ENABLE_TASK_IAM_ROLE=true\n' >> /etc/ecs/ecs.config
  SH

  tags = { Name = "openclaw-hq" }

  lifecycle { ignore_changes = [ami] }

  depends_on = [aws_ecs_cluster.this, aws_iam_role_policy_attachment.host]
}

resource "aws_volume_attachment" "data" {
  device_name = "/dev/sdf"
  volume_id   = aws_ebs_volume.data.id
  instance_id = aws_instance.host.id
}
