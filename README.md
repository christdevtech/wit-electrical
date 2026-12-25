# WIT Electrical on Cloudflare Workers

The Cloudflare migration uses Payload, OpenNext, D1 and R2. The [migration log](docs/migrations/cloudflare-log.md) records release references, verification results and cutover gates. The running VPS source snapshot is retained on `codex/vps-20260909-security`.

## Local development

1. Install Node 26.13.1 and pnpm 11.8.0, then run `pnpm install --frozen-lockfile`.
2. Set local `PAYLOAD_SECRET` in `.dev.vars`. Provide a local `PREVIEW_SECRET` to exercise authenticated draft preview.
3. Run `pnpm payload migrate` to initialize the default local D1 binding.
4. Run `pnpm dev` for development or `pnpm preview` to build and serve the packaged Worker.
5. Run `pnpm generate:types`, `pnpm generate:importmap`, `pnpm exec tsc --noEmit`, and `pnpm test:int` to check the project.

`pnpm payload migrate` connects only to local D1. Hosted restores use separate, explicitly targeted Wrangler D1 schema and foreign-key-ordered data imports. Apply the migration runbook before deploying to the live hostname.

