# Move Propler production state to S3 (not applied)

Blocked: the current `terraform.tfstate` is not in this repository or in any account bucket checked.
Run these on the machine that holds it, after `ses-spf.patch` is applied to the code.

1. Back up `terraform.tfstate` somewhere private.
2. Add to the `terraform` block in `infra/propler-infra/main.tf`:

       backend "s3" {
         bucket       = "openclaw-tfstate-564663679712"
         key          = "propler-prod/terraform.tfstate"
         region       = "af-south-1"
         encrypt      = true
         use_lockfile = true
       }

3. `terraform init -migrate-state`
4. `terraform plan` and stop if it shows any destroy or replace.

A separate bucket for Propler state is cleaner if the platform and the product will have different operators.
