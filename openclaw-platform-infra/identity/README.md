# IAM Roles Anywhere

Replaces the long-lived `Aibot` access keys with one-hour credentials for callers outside AWS.
Fargate tasks use ECS task roles and do not use this.

| Role | Access |
| --- | --- |
| `openclaw-operator-readonly` | List and view, plus the Phase 0 checks |
| `openclaw-operator-admin` | AdministratorAccess, with SES and WorkMail in `eu-west-1` denied. For Terraform applies |

## Set up

1. On your own machine: `./make-certs.sh`. It writes to `~/.openclaw-pki`. Keep `ca.key` offline and never upload it.
2. Once, create the state bucket:

   ```bash
   aws s3api create-bucket --bucket openclaw-tfstate-564663679712 --region af-south-1 \
     --create-bucket-configuration LocationConstraint=af-south-1
   aws s3api put-bucket-versioning --bucket openclaw-tfstate-564663679712 \
     --versioning-configuration Status=Enabled
   aws s3api put-public-access-block --bucket openclaw-tfstate-564663679712 \
     --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
   ```

3. `terraform init && terraform apply -var ca_cert_path=$HOME/.openclaw-pki/ca.pem`
4. Install `aws_signing_helper` from the AWS IAM Roles Anywhere documentation, then put the
   `credential_process` output into a profile in `~/.aws/config`.
5. Check: `aws sts get-caller-identity --profile <profile>`.

## Retire the keys

Only after every caller of a key uses a role. Deactivate first (reversible), watch for a week, then delete.

## Revoke

Disable the trust anchor or the profile. Sessions already issued last up to one hour.
