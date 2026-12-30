output "ecr_repository" { value = aws_ecr_repository.runtime.repository_url }
output "cluster" { value = aws_ecs_cluster.this.name }
output "ssm_prefix" { value = "/openclaw/tenants/propler" }
