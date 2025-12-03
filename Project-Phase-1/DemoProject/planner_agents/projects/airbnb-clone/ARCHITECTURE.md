# ARCHITECTURE — Airbnb-clone (MVP)

## Overview

This document summarizes the deployment topology, service boundaries, and infra modules required for the MVP.

## Components

- Frontend: Next.js (React + TypeScript) deployed to Vercel. SSR for public/search pages.
- Backend API: Node.js + TypeScript (NestJS recommended) deployed to Render (Web Service).
- Background Workers: Render background workers (BullMQ + Redis) for image processing and hold expiry.
- Database: PostgreSQL (managed RDS/Render Postgres). Required extensions: `pgcrypto`, `btree_gist`, optional `postgis`.
- Cache & Queue: Redis (managed). Use BullMQ for delayed jobs and queues.
- Object Storage: S3 (production) — CloudFront or Vercel CDN for delivery. MinIO in dev.

## Deployment Topology

- Vercel (frontend) -> public CDN -> calls Backend API at `api.example.com` (Render service behind ALB)
- Render Web Service (API) -> connects to Postgres, Redis, and S3
- Workers (Render background worker) -> subscribe to Redis queues, read/write to Postgres and S3

## Network & Secrets

- Use environment variables in Vercel and Render for secrets (`DATABASE_URL`, `REDIS_URL`, `S3_*`, `JWT_SECRET`).
- Do NOT store secrets in repo. Use provider secrets manager. Use Terraform to provision secrets (AWS Secrets Manager) in production.

## Terraform Modules (suggested)

- `network` — VPC, subnets, security groups (if AWS)
- `database` — RDS/Aurora Postgres with parameter group enabling extensions
- `cache` — ElastiCache Redis or managed Redis
- `storage` — S3 buckets and CloudFront distributions
- `compute` — ECS/ECR or Render service manifests (if using AWS native, include ECS)
- `ci_cd` — IAM roles for GitHub Actions deploy

## Notes & Next Steps for A02

- Confirm managed Postgres supports the required extensions before applying migrations.
- Create Terraform skeleton and exact module inputs (region, instance sizes, backups, monitoring).
