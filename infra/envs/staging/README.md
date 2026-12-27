# Staging

Staging is not applied by this change. Add it by copying `infra/envs/prod` to a working tree that uses the same modules and a separate state key.

1. Set the backend key to `staging/terraform.tfstate` in the same state bucket.
2. Set `environment = "staging"` so names, tags, buckets and roles do not collide with prod.
3. Keep `dns_enabled = false` until a staging hostname is chosen. Do not point `propler.co.za` at staging.
4. Use the same Cape Town region, a `db.t4g.micro` instance, and `desired_count = 1` after the staging image exists.
5. Give staging its own alarm email and a smaller budget.

Do not share the prod documents bucket, database or Paystack secret with staging.
