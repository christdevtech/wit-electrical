# WIT Electrical Cloudflare migration log

- Production hostnames are `witelectrical.com` and `www.witelectrical.com`.
- Migration branch is `codex/cloudflare-d1` in a separate orphan worktree.
- VPS `178.105.158.232` serves `wit-electrical:20260909-security` with image digest `sha256:d2b5afd4a6838afb33e48ea31e100846fd90492ce2f786303d519e7dad554382` and release directory `/opt/wit-electrical/releases/20260909-security`. The image has no revision label. The manifest, lockfile, and Payload config match the working copy byte for byte. Full source verification is pending.
- Cloudflare account `1109864c67844975308f062137838975` owns active zone `6fd1d7a5e51666fcb98e48e421c64614`. Authority is `cody.ns.cloudflare.com` and `opal.ns.cloudflare.com`.
- Proxied A and AAAA records point to `178.105.158.232` and `2a01:4f8:c015:9558::1`. The proxied `www` CNAME points to the apex. Apex returned 200. The alias returned 301 to the apex. Mail uses two Spacemail MX records, an autodiscover SRV record, and TXT records.
- Production writes are on the VPS. The target account currently has no WIT Electrical Worker, D1 database, or dedicated R2 bucket.

| Phase | Status | Evidence or remaining work |
| --- | --- | --- |
| Deployed baseline and dependency inventory | in progress | Running VPS image and Cloudflare DNS verified on 2026-12-25. Match deployed source and inventory Atlas and shared R2. |
| Fresh Quickstart scaffold and smoke test | verified | CLI 3.97.0 and corrected OpenNext scaffold passed the local workerd and R2 smoke test. |
| Site code port and D1 schema | verified | Port builds, types and import map regenerate, and baseline schema applies to empty workerd D1. |
| Data and media import rehearsal | in progress | Redacted local restore and R2 byte checks passed. Hosted rehearsal and full backup remain open. |
| Pre-cutover parity and integration checks | in progress | Local HTTP, authorization, legacy login and media checks passed. Hosted CMS and rollback verification remain open. |
| Cutover and rollback rehearsal | pending | Verify recovery and reconciliation of writes. |
| Production cutover and monitoring | pending | Pre-cutover checks must pass. |

## Source baseline and inventory

- The release archive captured over SSH has SHA-256 `c31c77487c5871b1595e3261efffe2a93f534efcd21dc48dda543fd3bd3f87da`. `ded3e844545ddab2d44623f4d9f077887effa0d9` on `codex/vps-20260909-security` records the source copied from the release directory, with Git line-ending normalization and generated sitemaps excluded. This is a retrospective source snapshot. The original image build SHA remains unverified because the release archive and image omit Git metadata.
- A hash comparison matched 267 of 275 deployed files to the original working copy. Eight deployment, documentation, generated or TypeScript configuration files differed. The port uses the VPS snapshot.
- Read-only Atlas snapshot on 2026-12-25 recorded 4 published pages, 9 published services, 0 posts, 24 media, 6 categories, 0 staff, 0 partnerships, 2 users with local passwords, 1 form, 2 form submissions, 9 search records, 3 globals, 23 preferences, 92 page revisions, and 37 service revisions. Redirects, post revisions, jobs, KV, locks and migration history were empty. Payload 3.88.0, Next.js 16.3.4, Node.js 22.23.2.
- Media source is `payload-cms` in account `da1236b83cfcd90ab58933829ab4def5`. Media records reference 24 originals and 135 saved variants. Some records have no stored prefix and the other records specify `wit-electrical-media`. Resolve both cases against the shared bucket before any copy.
- Public baseline returned 200 for `/`, `/services`, `/admin`, `/robots.txt`, and `/sitemap.xml`. Anonymous `/api/users` and `/api/form-submissions` returned 403. The `www` 301 preserved `/services?migration=check`.
- Reviewed source plugins for redirects, nested categories, SEO, forms and search. Pages, posts and services support scheduled publishing. No WIT Electrical entry matched root's crontab and the live jobs collection was empty. Verify other scheduling sources and form notification transport during rehearsal.

## Quickstart

- Command `npx --yes create-payload-app@3.97.0 -n wit-electrical-cloudflare -t with-cloudflare-d1 --use-pnpm --no-agent` generated Payload and D1/R2 adapters 3.97.0, Next 16.4.6, OpenNext 1.20.1 and Wrangler ~4.116.0 with Node 26.13.1.
- The starter imported an absent `src/db/migrations` path. Removed the unused import and kept the generated `src/migrations` directory. Adopted the pilot's Windows hoisted pnpm layout, Next 16.5.3, OpenNext 1.21.2 and Wrangler 4.177.0 for preview-manifest support. Scaffold bindings are local and both remote preview URL types are disabled.

- The corrected scaffold passed a frozen install, binding and Payload type generation, admin import-map generation, `tsc --noEmit`, and local migration `20260918_151419_initial`. The packaged Worker served its starter homepage on local workerd. First-user registration, login, session, dashboard and byte-for-byte R2 upload retrieval passed. Wrangler dry run packaged 109 assets and reported 3,668.70 KiB compressed. Official template smoke test is `tests/smoke/cloudflare.ts` at this checkpoint.
- Media follow-up found 109 objects in the source site's R2 prefix (40,344,772 bytes). All 109 also returned HTTP 200 on the live site. The remaining 50 CMS-linked files (8 originals and 42 variants) returned HTTP 403 at the recorded URLs. The current release and container have no local media files. Similar filenames exist under other sites' prefixes and cannot establish ownership or byte equivalence. Media parity remains open pending a safe source mapping and local replay of the existing failures.
- The single form has two configured notifications. Confirm the live delivery behavior and preserve submission storage using isolated fixtures.


## Site port and local rehearsal

- Ported the verified VPS snapshot with text IDs, JSON block layouts, the D1 adapter and R2 binding. Preserved existing frontend paths, CMS roles and access checks, and used the pilot's Cloudflare Images adapter for editing and image variants. Public page rendering reads from D1 at request time so OpenNext builds without CMS data. The port fixes the existing search results error by selecting the document relationship and handling unavailable relationships.
- Verified Payload and Wrangler type generation, the admin import map, `tsc --noEmit`, and migration `20261225_054703_electrical_initial` on empty local D1. Wrangler dry run on the initial site build reported 4,477.80 KiB compressed and 170 assets. Bundle warnings came from dependencies.
- The snapshot collected on 2026-12-25 used one Atlas snapshot session and redacted CMS login credentials, form submission values, configured email destinations, and preference values. Private snapshot SHA-256: `e8b5ea03cb7adaf725acf178a144b36ff18af94c53e0c95c0c22e1af6bebd28`. The import preserved source IDs and matched counts for 4 pages, 9 services, 24 media rows, 9 search rows, all 129 revisions, 23 preferences and both redacted form submissions. `PRAGMA foreign_key_check` was empty. The importer refuses a partial destination and was rerun against a fresh isolated D1 instance after an initial missing category-title constraint.
- Local packaged Worker returned HTTP 200 for home, services, admin, sitemaps and robots. Anonymous user and form submission reads returned 403. A disposable account in the old Payload format signed in and issued a session with the imported account ID.
- Locally verified 109 site media objects after copying from the live public URLs. The copy matches the CMS size and content type and verifies the destination SHA-256 against the downloaded bytes. Report SHA-256: `34b38ecf0e051728ecdd7a6fc40b8bf57a13ffd872cc597c032df59b98dbb664`. The public endpoint served a migrated JPEG. The prior 50 unavailable URLs still lack a verified backup. The production copy must use the source R2 API so custom object metadata is retained.
- Zero Trust rehearsal application `da70f454-4efb-437b-a0c5-3d0be2055040` on `wit-electrical-rehearsal.wit-link-worker.workers.dev` uses the same single-operator allowlist as the WIT Consultancy candidate. The temporary D1 database is `8d45713a-25a7-4fc0-8eba-a709e0758e5d` and temporary bucket is `wit-electrical-rehearsal` in WEUR. Delete these isolated resources after hosted evidence is collected and they are no longer needed for verification.

## Hosted rehearsal checkpoint

- 2026-12-25 06:58 CET. Deployed port commit `0031b574e72381511182466a3d2ef9985b4433dc`. Version `92c0937d-5cfd-42a8-aed9-e47b055b2dff`, deployment `e4e23cbe-5c92-43ee-b816-da5b57649882`, startup 331 ms. Cloudflare Access blocked anonymous requests to the homepage, admin, login, user API, media API, form submissions API and favicon with 302 redirects. Worker version URLs are disabled.
- Applied the schema and 443 foreign-key-ordered rows separately to hosted rehearsal D1. Database size after import was 1.90 MB. Recovery bookmark `00000001-0000000f-0000514c-1354057595704ea7a4285ecf5c8670f1`. Hosted checks matched 4 pages, 9 services, 24 media records, 2 redacted submissions and 129 revisions. `PRAGMA foreign_key_check` returned no rows.
- Local offline reconciliation verified original IDs, revision parent IDs, statuses, timestamps, page block JSON and service rich text for all 13 live documents and 129 revisions. The restored R2 sample matched the source SHA-256. Existing integration test passed with a Node test environment after removing the browser DOM setup that prevented Wrangler's esbuild import.
- VPS apex returned HTTP 200 and the alias returned 301 with its path and query preserved. The apex DNS and production write target remain on the VPS. Next gate is signed-in verification of the hosted Worker, followed by production backup and rollback rehearsal.
