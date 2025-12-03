# infra/ — Terraform skeleton (placeholder)

This folder will contain Terraform modules and environments for provisioning production infrastructure.

Suggested layout:

- `infra/modules/database` — RDS/Aurora Postgres module
- `infra/modules/redis` — managed Redis module
- `infra/modules/storage` — S3 + CloudFront
- `infra/modules/compute` — ECS/ECR or service definitions
- `infra/envs/staging` — staging workspace and tfvars
- `infra/envs/prod` — production workspace and tfvars

Do not commit secrets. Use remote state and a secrets manager.
