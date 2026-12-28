# Payload CMS migration to Cloudflare

Use this directive in each Payload CMS repository. Keep the migration record in that repository so a future maintainer can see what changed, which release was deployed to each platform, how live data was transferred, and what remains to be done.

## Goal

Scaffold a new Cloudflare application using Payload’s **Quickstart with `create-payload-app`** and the official `with-cloudflare-d1` template. The generated app is the base for the Cloudflare branch. Port the existing site into it, preserving the frontend, public URLs, CMS content, admin behavior, access rules, and business workflows. Use D1 for Payload data and R2 for uploads. Keep a deployable VPS release track throughout the migration.

## Fleet progress

Updated **2026-12-27**. **9 of 17 sites are live on Cloudflare Workers with Payload D1.** The other 8 have no completed cutover recorded here.

**VPS `178.105.158.232` was decommissioned on 2026-12-25.** All four sites formerly hosted there have completed their cutovers. The former VPS is unavailable for direct rollback. Use the site migration logs for Worker and data recovery procedures. A return to VPS hosting would require a replacement origin restored from retained releases and backups, with current Cloudflare writes reconciled first.

| Site | Status | Production cutover | Verification recorded |
| --- | --- | --- | --- |
| `witconsultancy.org` | Complete | 2026-12-24 | Apex Worker, migrated CMS sign-in, R2 media, Cron and originless DNS. |
| `witelectrical.com` | Complete | 2026-12-25 | Apex Worker, public and CMS routes, reachable R2 media, redirects, scheduled publishing and originless DNS. Approved source-media exceptions are recorded in the site log. |
| `sduinstitute.com` | Complete | 2026-12-25 | Cloudflare DNS, production Worker cutover, scheduled publishing and retirement of temporary migration resources. |
| `churchpresenter.christdev.com` | Complete | 2026-12-25 | Production Worker and D1, account API checks, recovery copies and scheduled reconciliation. The old origin recorded at cutover is retired. |
| `wiltshirerefugeenetwork.org` | Complete | 2026-12-25 | Originless Worker routes, migrated CMS sign-in, D1 writes, scheduled publishing and responsive R2 media. |
| `christdev.com` | Complete | 2026-12-25 | Apex and www cutover, authoritative D1 and owner-confirmed live sign-in. The site log tracks production Calendar Cron monitoring. |
| `emosabamukong.com` | Complete | 2026-12-26 | DNS moved to the Workers Paid account. Apex and www routes, D1 writes, live CMS sign-in, R2 media and production Cron verified. |
| `primetimelawoffice.com` | Complete | 2026-12-26 | Apex and www Worker routes, existing admin sign-in on the protected candidate, authoritative D1, all 12 document verification links, R2 media and production Cron. |
| `kinsmenadvocates.com` | Complete | 2026-12-27 | Apex and www Worker routes, existing admin sign-in, authoritative D1, 125 preserved redirect checks, legacy media URLs and production Cron. |

Each project's Cloudflare branch contains its production cutover record in `docs/migrations/cloudflare-log.md`.

## Start in this repository

1. Read the repository’s instructions and check its working tree, deployment scripts, lockfile, and recent history. Identify the site from its production hostname and deployment configuration.
2. Identify the Git commit that produced the **running VPS release**. Record the commit, release or image tag, hostname, and production data sources. If the image has no commit metadata, use CI build records or release provenance to establish the match. Keep that gap open in the log until the baseline is verified.
3. Keep the running VPS commit as the **source reference** for the port. Create a separate Cloudflare branch, for example `migration/cloudflare-d1`. Use an empty orphan branch in its own Git worktree where the repository supports it. If repository tooling needs shared history, use a dedicated branch and scaffold the new application in a clean directory before bringing it into that branch. Keep the original checkout, any local work, and the VPS deploy branch or release tag available.
4. Start the migration log before scaffolding. Use the repository’s existing documentation location, or `docs/migrations/cloudflare-log.md`, and add it to the Cloudflare branch. Carry over any repository instructions that apply to the new branch.
5. Assess the **current project** against the inventory at the end of this directive. Check its actual collections, deployed services, and media configuration. Record discrepancies and treat live counts as a dated snapshot.

## Quickstart with create-payload-app

Run the official Quickstart from a clean workspace so the CLI creates a new app:

```sh
npx create-payload-app
```

Select **`with-cloudflare-d1`** when prompted. Use a compatible released CLI version, record its exact version and the generated dependency versions, and commit the lockfile. For a repeatable run, use the recorded CLI version in `npx create-payload-app@<version> -t with-cloudflare-d1`. Stage the generated project in the Cloudflare worktree, including its dotfiles and Cloudflare configuration. Use the repository’s intended app location and Git metadata. [Payload Quickstart](https://payloadcms.com/docs/getting-started/installation#quickstart-with-create-payload-app) · [Payload 3.x CLI template list](https://raw.githubusercontent.com/payloadcms/payload/3.x/packages/create-payload-app/src/lib/templates.ts)

Verify the fresh scaffold before bringing in project code. Install from the generated lockfile, apply the starter schema to local D1, build and run the OpenNext bundle under `workerd`, and smoke-test the starter page, admin sign-in with a disposable user, and a local R2 upload. Record the results and commit the working scaffold separately from the site port. If the starter fails, reproduce the failure on the clean scaffold and check the selected release for a documented fix or a compatible release before importing project code.

## When a project cannot be ported as planned

If a required feature, data model, or integration cannot be carried across with equivalent behavior, mark the project or affected component `blocked`. Stop the affected rollout. Revert the migration changes that failed back to the last verified Cloudflare checkpoint, preserving unrelated work, successful port commits, and the migration log. If a shared branch already contains the failed commits, use a revert commit so the work and rollback remain traceable. Keep the VPS release authoritative during a pre-cutover blocker. If Cloudflare has already accepted production writes, use the cutover rollback procedure below.

Record the exact blocker, affected behavior or data, what was tested, and the recommended next step with its trade-offs. Depending on the project, that may mean keeping it on the VPS, running the incompatible service separately, or scheduling a specific redesign before returning to D1. Get a decision before adopting an approach that changes the site’s behavior, data fidelity, or migration scope.

## Deployment tracks

| Track | Deploy from | Data and runtime |
|---|---|---|
| VPS | Existing deploy branch or a recorded release tag | Docker and Caddy, with the repository’s existing MongoDB and storage configuration |
| Cloudflare local rehearsal | Cloudflare migration branch, identified by commit SHA | Packaged OpenNext build running in `workerd` with local D1 and R2, an isolated dataset, and test integrations |
| Cloudflare production | Reviewed Cloudflare release commit or tag | A dedicated Worker and D1 database with explicit R2 bindings. Verify over a protected `workers.dev` URL before attaching the live domain. |

Record the exact commit or tag and build command for each target, including how to redeploy it from a clean checkout. If the repo uses separate branches long term, document how shared application fixes land on both. Use the locally tested release commit for the pre-cutover Cloudflare deployment, record its Worker version or deployment ID, and use that release when attaching the live hostname. Use explicit environment selection for deployment and database commands.

### Pre-cutover testing and cost

- Keep the live hostname on the VPS while testing the Cloudflare production Worker over `workers.dev`. Protect the URL with Cloudflare Access before loading live or sensitive data, and verify anonymous access is blocked. Treat any Worker Version URL as connected to the resources configured for that version. Use isolated test bindings for checks that write data or trigger integration side effects. [Cloudflare workers.dev routing](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) · [Worker Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
- Use one ongoing Cloudflare environment per site by default. Create temporary, isolated remote staging only when a test needs remote Cloudflare behavior and cannot safely run against the destination bindings. Use a test dataset and copy only the R2 objects the rehearsal needs, except where a full copy is required to prove parity. Record the purpose, resource IDs, and cleanup plan in the log. Verify cleanup of confirmed test resources after collecting the evidence.
- The Workers Paid minimum is billed per account. Extra environments draw on the same account allowances for Worker requests and CPU, D1 reads, writes and stored data, and R2 operations and storage. Record which Cloudflare account will host each site and check usage during large imports, particularly Campus. A fleet spread across paid accounts has a separate minimum for each paid account. [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

During a production transition, designate one authoritative write target and one active scheduler or worker for each workflow. A VPS rollback after Cloudflare accepts writes requires a verified way to retain and reconcile those writes before MongoDB resumes as the production write target.

## Keep the work tracked

- On every work session, update the log with the task, files or configuration changed, why the change was made, the check performed, its result, and the next action. Commit the log alongside the related work where possible. Use a PR or release reference to link multiple commits when appropriate.
- Track changes outside Git too, including Worker and binding changes, DNS, Caddy rules, schedules, backup and import runs, integrations, deployment IDs, and recovery actions. Include the time and timezone, target environment, outcome, and a durable reference to evidence.
- Keep a status and an evidence reference for every migration phase. Use `pending`, `in progress`, `blocked`, `verified`, or `not applicable`. State what remains when handing off the work. Record decisions that affect fidelity or operations in the log.
- Store migration code, schema migrations, test fixtures, and verification commands in the repository. Use synthetic fixtures for automated tests. Record references to backups, checksums, and restricted reports in Git. Keep secret values, live dumps, account credentials, and personal data in their designated secured storage.

### Migration log starter

```markdown
# Cloudflare migration log

- Project and production hostnames:
- VPS baseline SHA, image or release, and deploy reference:
- Cloudflare branch, protected pre-cutover URL, and release reference:
- Quickstart command, CLI and dependency versions, and verified scaffold commit:
- Authoritative DNS zone, Cloudflare account, and hostname cutover plan:
- Site-specific migration requirements, test evidence, and blockers:
- VPS performance baseline and comparable Cloudflare measurements:
- Temporary remote staging resources and cleanup, if used:
- Production write target and active job runners:
- Source data/storage inventory and secure evidence location:
- Overall status and next action:

| Phase | Status | Evidence or remaining work |
| --- | --- | --- |
| Deployed baseline and dependency inventory | pending | |
| Fresh Quickstart scaffold and smoke test | pending | |
| Site code port and D1 schema | pending | |
| Data and media import rehearsal | pending | |
| Pre-cutover parity and integration checks | pending | |
| Public HTML cache, publish invalidation, and mobile performance | pending | |
| Cutover and rollback rehearsal | pending | |
| Production cutover and monitoring | pending | |

| Date/time and timezone | Change or decision | Target and commit/PR/run | Verification and result | Next action |
| --- | --- | --- | --- | --- |
| YYYY-MM-DD HH:MM TZ | | | | |
```

For each rehearsal and cutover, capture source snapshot time or change watermark, destination environment, migration version, record totals by logical collection and status, failures or exceptions, media verification, elapsed time, and the release/cutover decision. Record the recovery point and rollback route with the same run.

## Migration checklist

### 1. Inventory the deployed application

- [ ] Capture current hostnames, aliases, status codes, redirects and rewrites, representative public pages, admin and API routes, and existing deployment and smoke-test commands.
- [ ] Inventory Payload and Next.js versions, plugins, collections, globals, authentication, drafts and versions, localization, and dependencies referenced directly by application code. Include live MongoDB collections outside Payload’s current config, such as locks, payment events, analytics, MFA, or older data.
- [ ] Inventory production data sources and integrations. Include R2 and local files, public and private media, queues and schedules, Redis, PDF and video services, email, OAuth, webhooks, payments, backup jobs, and desktop clients where present. Record the expected behavior and how to verify it.

### 2. Port the existing application into the verified scaffold

- [ ] Bring over the frontend, routes, components, styles, assets, CMS collections, blocks, globals, hooks, plugins, access rules, and integrations in small, tested commits. Keep the scaffold’s Workers, OpenNext, D1, and R2 configuration as the baseline. Merge the site-specific settings and dependencies each feature requires. Use the VPS package manifest, Payload config, MongoDB migrations, and deployment files as references when choosing what to port.
- [ ] Regenerate Payload types and the admin import map as project files move over. Generate and commit the D1 schema migrations for the ported model, and verify a clean database can apply the full resulting migration sequence.
- [ ] Replace MongoDB-specific code paths with equivalent behavior supported by the target adapter or a service selected for that dependency. Test concurrent numbering, locks, idempotency, and other behaviors that rely on MongoDB semantics.
- [ ] Test the packaged Worker with `workerd` and verify the deployed release over the protected `workers.dev` URL. Test admin login and read behavior against the destination. Exercise editing, publishing, uploads, and side-effecting flows using isolated test data and bindings. Check Worker limits and D1 table width, row size, parameter counts, query performance, and database size using the migrated dataset.
- [ ] Assign an owner for each job schedule, webhook, queue, and sidecar. Check that a retry or overlapping job cannot duplicate a payment, email, payout, or other side effect.
- [ ] Implement the [Payload performance release standard](#payload-performance-release-standard) on the Cloudflare branch. Record the anonymous cache allowlist, the publish invalidation path, the public media configuration and the mobile baseline.

### 3. Rehearse live-data migration

- [ ] Use a consistent, restorable source backup and a repeatable importer. Generate the destination schema first. Define the final transfer method before rehearsal, either a complete repeat import during a write freeze or a tested final delta that also captures deletions. Verify resume or rerun behavior on an interrupted import.
- [ ] Preserve record IDs where supported, along with relationships, field values, timestamps, rich text, locales, history, globals, forms, roles, and business data. Where an ID needs mapping, retain a durable mapping and verify every dependent record, URL, API consumer, and embedded reference. Account for legacy records outside the current schema explicitly.
- [ ] Verify existing credential compatibility without exposing credentials. Rehearse user login, role checks, password reset and MFA when used. Record any intended session or reauthentication change before cutover. Keep outbound email, jobs, and webhooks isolated during imports and rehearsals.
- [ ] Reuse compatible R2 objects or copy them with the same keys, content types, and access rules. Compare object counts and checksums where files move. Validate public URLs, variants, legacy rewrites, download links, and denied access to private files.
- [ ] Compare source and target logical records, including unpublished and historical material. Check counts, normalized field values, orphan references, and key invariants such as payment totals, license state, and pending jobs. Compare rendered routes, redirects, CMS behavior, and integration results against production baselines. Log and resolve differences before declaring parity.

### 4. Release, cut over, and monitor

- [ ] Record the exact Cloudflare and VPS release refs, affected DNS records, backups, D1 Time Travel bookmark where applicable, public/private smoke tests, rollback procedure, and how to reconcile any writes accepted after cutover. Rehearse recovery with isolated data and verify the deployed release at its protected URL. Keep the VPS authoritative, with Cloudflare public writes, real webhook deliveries, and job processing disabled during verification. Confirm the production migration request covers the write freeze and routing changes.
- [ ] During the cutover window, pause source writes and relevant job processors, take the final recovery point, run the final transfer, and validate the result. Attach the planned hostnames to the verified release. Check routing, TLS, canonical URLs, cookie behavior, redirects, and any hostname-dependent OAuth or webhook configuration. Enable Cloudflare writes and the designated job processors after those checks pass.
- [ ] Check real production login, publishing, serving uploads, and applicable transaction or webhook flows. Monitor application errors, queue backlog, and business reconciliation. Keep the VPS release and recovery materials available through the agreed rollback window.
- [ ] Verify publish invalidation with isolated data before cutover. After deployment, verify cache hits and bypasses, repeat the mobile tests and record the cold and warm results in the migration log.
- [ ] Close the migration log with the deployed commit, Worker deployment ID, cutover time, evidence of parity, and any remaining work. Disable unused `workers.dev` and version URLs after cutover or retain Access protection if needed for operations. Record temporary environment cleanup. Document how both platform releases are built and when production can safely switch between them.

## Procedures verified in the WIT Consultancy pilot

WIT Consultancy is live on Cloudflare. Use these procedures across both VPS fleets and record which checks apply to each site. The pilot's evidence and example scripts are in the WIT repository on `codex/cloudflare-d1`, under `docs/migrations/cloudflare-log.md` and `scripts/migration/`.

### Build, authentication and rehearsal access

- **Prove the release in the hosted runtime.** Package the Quickstart scaffold and retest after porting plugins and custom admin code. Record the Next.js, OpenNext, Payload, Wrangler, Node and package-manager versions that passed. If packaging fails, check the generated migration import, the package-manager install layout on Windows, and the Next.js preview manifest before altering site code. If Wrangler reports startup budget issues, measure them and test deferring OpenNext initialization to the first event where appropriate. WIT used a hoisted install to resolve its Windows packaging issue. [OpenNext Windows packaging issue](https://github.com/opennextjs/opennextjs-cloudflare/issues/414) · [OpenNext preview manifest issue](https://github.com/opennextjs/opennextjs-cloudflare/issues/1355)
- **Verify existing accounts on hosted Cloudflare.** First use a disposable account with the same Payload credential format, then have the owner sign in on the protected candidate with their existing account. Check roles, password reset, MFA and email where applicable. Protect account exports and record what happens to preferences, sessions, reset tokens, document locks and pending jobs. Verify fresh session issuance if sessions are being replaced.
- **Use isolated resources for write tests.** For temporary hosted rehearsal, use isolated D1 and R2 bindings, synthetic or redacted data, and scoped, short-lived credentials. Exercise Access rules both anonymously and signed in, including admin, private API and draft-preview routes. If a separate public review is needed, serve only approved published content and public media with `noindex` on that review host. Verify the production candidate separately with its exact bindings, access protection and writes gated.

### Hosted D1, R2 and scheduled work

- **Rehearse the import on hosted D1 with the real schema shape.** Preserve MongoDB ObjectIDs as text where the adapter and consumers support it. Consider blocks stored as JSON when normalized layouts hit adapter limits. Prove the editor can reopen and save them, and compare relationships, drafts and versions. Apply schema and data separately, write in foreign-key dependency order, and run `PRAGMA foreign_key_check`. Compare logical fields, IDs and counts after the hosted restore. The WIT dump that relied on deferred foreign-key checks passed locally and rolled back on hosted D1. See `order-d1-data.ts` in the WIT migration scripts. [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- **Derive the media inventory from CMS records.** Enumerate originals and saved variants and resolve their actual object keys, including any extra namespace on a shared bucket. For cross-account copies, preserve the keys and filenames expected by the app, then verify file size, SHA-256, Content-Type and custom metadata. Test legacy URLs, paths with spaces, and a real CMS upload. For image-heavy sites, verify each required size and a focal-point edit against the new image pipeline. Use the Images binding where it reproduces the required behavior. [R2 API](https://developers.cloudflare.com/r2/api/) · [Images binding](https://developers.cloudflare.com/images/optimization/binding/)
- **Prove the hosted scheduler.** Where scheduled publishing or other jobs exist, enqueue representative test jobs in isolated D1 and observe them complete via the hosted trigger. If the runner has an HTTP endpoint, verify an ordinary CMS session cannot invoke it. Reconcile pending work and switch scheduler ownership once at cutover. A persisted gate like WIT's can keep writes and scheduled work disabled until routing and login pass. [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

### Cutover, recovery and cleanup

- **Refresh the transfer just before routing.** Compare a consistent final source fingerprint covering content and history to the rehearsal snapshot. Reconcile the remaining object changes and account for private rows. Use a write freeze or a proven reconciliation method with concurrent editors, integrations, or payments. Record any explicitly approved exception with evidence that source changes were accounted for.
- **Rehearse routing and data recovery separately.** Consider a hostname-specific Workers Route when retaining the VPS-backed DNS record and existing aliases makes rollback easier. Verify on a temporary hostname that removing the route restores the intended fallback. Test a D1 Time Travel restore and an exact-byte R2 restore with isolated resources. Record the recovery point before enabling writes. If reverting after Cloudflare accepts writes, preserve and reconcile those changes before enabling the VPS write path and reassigning the jobs. [Workers Routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) · [Worker version rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
- **Retire temporary resources in dependency order.** Inventory rehearsal Worker routes, Cron triggers, media domains, Access apps, D1 databases and R2 buckets. Confirm what production and rollback still use. Resolve any unmatched rehearsal objects before removing the temporary Worker and emptying its dedicated bucket. Retire rehearsal Access and credentials, and record the separate disposition of any rehearsal D1 database containing account data. Recheck production pages, private routes, media, scheduled work and the VPS fallback afterward. [R2 bucket deletion](https://developers.cloudflare.com/r2/buckets/delete-buckets/)

### Performance before and after cutover

- **Compare like for like.** Measure the VPS and Cloudflare using the same browser, device, throttling and audience region. Repeat representative public and authenticated flows. Separate first and repeat visits and record edge cache hits and misses. Capture TTFB, FCP, LCP and CLS, the LCP element, image sizes, compression and cache headers.
- **Serve responsive public media from a dedicated hostname.** Use `media.<site-domain>` attached to a dedicated public R2 bucket. A dedicated media Worker may retain an existing hostname or an access boundary. Serve CMS images directly from that hostname with the saved, same-aspect-ratio variants in `srcset`, a suitable `sizes` value, and a version key derived from the CMS update time. Preload only the primary above-the-fold image. Skip a redundant Next.js image transform when the stored variants already provide a good fit. Preserve existing Payload media URLs, download behavior, and the original-file fallback. Keep unrelated objects and private files in protected storage. Before release, verify TLS, real browser-selected widths and bytes, the legacy URLs and a representative cache hit. Keep the public file prefix and media hostname in the site migration log. [Public R2 buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/#custom-domains)
- **Measure request and render changes independently.** Reuse per-request CMS reads, parallelize independent queries, and render above-the-fold content visibly in the initial HTML. When relevant, check paint with JavaScript disabled, theme behavior, compression, immutable caching for fingerprinted assets and response times from the audience's regions. [Workers placement](https://developers.cloudflare.com/workers/configuration/placement/)
- **Monitor field performance where available.** Use lab checks for regressions and track the real-user 75th percentile for LCP, INP and CLS. Use the recommended thresholds of LCP at or below 2.5 seconds, INP at or below 200 milliseconds, and CLS at or below 0.1. Review cold-response outliers and verify critical workflows after release. [Web Vitals](https://web.dev/articles/vitals)

## Payload performance release standard

Implement this standard on the Cloudflare Quickstart branch during the code port. Apply anonymous HTML caching to eligible public pages and apply the mobile checks to every site. Record any route-level exception, the reason, and the alternative used in the migration log.

### Cache public HTML and invalidate it on publish

- **Allowlist canonical anonymous pages.** Include published detail pages and listings whose HTML is the same for every eligible request. Bypass admin, APIs, preview, sessions, unknown cookies, range and conditional requests, Next.js navigation and server actions, and live workflows. Treat locale, currency, enrollment, availability, timed admissions and booking as response dependencies. Include them in the cache key only when the variants and write paths can be verified. Preserve query parameters that affect content. Strip only known tracking parameters and send a canonical anonymous request to the renderer.
- **Serve warm HTML before entering the renderer.** Put a named cache-enabled Workers entrypoint behind the existing request and access checks. Store successful `200 text/html` responses that set no cookies and have no wildcard `Vary` header. Use an edge fallback TTL of 15 minutes and return `Cache-Control: private, no-store` to browsers. A warm hit should skip OpenNext, Payload and any database lookup or Container request. [Workers Cache configuration](https://developers.cloudflare.com/workers/cache/configuration/)
- **Purge after the write completes.** Collect tags in Payload hooks for publish and edits to published documents, unpublish, delete, dependent lists, shared settings and shared media. Flush tags from the named entrypoint after REST, GraphQL or scheduled publication returns. Keep the existing Next.js revalidation hooks. On Containers, bind the purge signal to a trusted origin response after the database operation completes, or use an authenticated post-commit internal service call for writes outside the request. Strip internal markers at the gateway. Cover every pathway that can change the cached document before enabling the route. [Workers Cache purge](https://developers.cloudflare.com/workers/cache/purge/) · [Payload collection hooks](https://payloadcms.com/docs/hooks/collections)
- **Record sites without eligible content.** A Payload install can manage licensing, exams, payments or other private application state while its public marketing pages come entirely from code. Record that distinction and the routes reviewed. Evaluate public catalog or profile routes separately when translations, account state, live inventory or other collections affect their HTML.

### Published HTML rollout on 2026-12-28

Homepage, published pages, services, posts and public listings.

The services listing used 84 ms median Worker CPU over four baseline requests and below 1 ms over three warm requests.

Live Worker version: 7094e5d3-0c5f-4a49-86e4-981fbdccd9b0. Rollback version: 86551de4-7358-445f-acc5-8a8860e56925.

### Reduce mobile startup work

- Serve the first hero visibly in the initial HTML. Preload that slide only, use responsive WebP variants on the public R2 hostname where measured savings warrant them, and retain working legacy URLs and original-image fallbacks. Keep derivatives tied to the source revision so a new CMS image serves its own variants. Remove a hero blur placeholder if it delays or obscures the measured largest paint. Load later carousel images when selected and verify navigation on mobile.
- Share CMS reads within a render, including the page and its metadata or settings used by the layout, header and footer. Use stable cache arguments and indexed redirect lookups by source URL. Verify the original redirect targets and status codes.
- Keep the full icon library in the CMS picker. On the public site, ship the small set of commonly used icons with an on-demand fallback. Defer analytics and nonessential scripts until after initial load where the site's tracking requirements allow. Confirm the first paint and public controls still work.

### Verify the release

- Before switching traffic, warm the same URL in an isolated copy from two Cloudflare locations. Publish a visible fixture edit through authenticated Payload and confirm `HIT` before the edit, `MISS` with the new content, then `HIT` with the new content. Verify unpublish and delete, as well as scheduled publication if used. Verify bypasses, existing admin access, redirects and media on the production candidate and live host. Use existing public content for live probes.
- Capture CPU for each site before and after using comparable anonymous requests to the same URL and edge location. Join Cloudflare Ray IDs with Worker telemetry and record sample counts, cold and warm results, and the active version. Keep Worker CPU separate from Container CPU and from latency. If CPU telemetry is unavailable, label it and record the observed cache hits and origin bypass.
- Run comparable mobile tests before and after deployment. Use at least three fresh browser sessions with the same device, CPU and network profile. Report median time to first byte and largest contentful paint, layout shift, image and JavaScript transfer, and the HTML cache result. Measure a cold response separately from warm cache hits. Record the results, commits, active Worker version, cache allowlist and rollback version in the migration log.

Reference implementations and release evidence are on `codex/public-html-performance`. See Kinsmen Advocates (`66bc6ff`, `b0ee444`) and PrimeTime Law Office (`4472a47`, `9d5a2b7`) for `publicHtmlCache.ts`, the Payload invalidation hooks, regression tests and `docs/migrations/cloudflare-log.md`.

## DNS readiness

DNS inventory updated on **2026-12-27**. **Ten Cloudflare-managed zones cover 15 Payload sites**, and **two externally managed zones cover two sites**. This records authoritative DNS delegation. Confirm the Cloudflare account, zone access, existing hostname records and proxy status during preflight.

| Authoritative zone | Payload sites in scope | Nameservers observed |
| --- | --- | --- |
| `christdev.com` | `christdev.com`, `academy.christdev.com`, `campus.christdev.com`, `churchpresenter.christdev.com`, `connectflow.christdev.com`, `proemail.christdev.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `emosabamukong.com` | `emosabamukong.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `marketplacecm.com` | `marketplacecm.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `primetimelawoffice.com` | `primetimelawoffice.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `skillup.cm` | `skillup.cm` | Cloudflare — `collins.ns.cloudflare.com`, `matias.ns.cloudflare.com` |
| `witconsultancy.org` | `witconsultancy.org` | Cloudflare — `cody.ns.cloudflare.com`, `opal.ns.cloudflare.com` |
| `abigailabamukong.com` | `abigailabamukong.com` | External — `ns1.mbonteh.com`, `ns2.mbonteh.com` |
| `kinsmenadvocates.com` | `kinsmenadvocates.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `sduinstitute.com` | `sduinstitute.com` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `smartvisioncm.com` | `smartvisioncm.com` | External — `launch1.spaceship.net`, `launch2.spaceship.net` |
| `wiltshirerefugeenetwork.org` | `wiltshirerefugeenetwork.org` | Cloudflare — `lee.ns.cloudflare.com`, `sofia.ns.cloudflare.com` |
| `witelectrical.com` | `witelectrical.com` | Cloudflare — `cody.ns.cloudflare.com`, `opal.ns.cloudflare.com` |

- **Cloudflare-managed zones.** Inventory the existing record, aliases, and rules for the exact hostname. Verify that the account can attach the Worker and that the target hostname has no conflicting record. Cut over the tested hostname independently. The `christdev.com` zone contains six Payload sites, so changing one host should preserve the routes for its siblings. [Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- **Externally managed zones.** For the standard Cloudflare Custom Domain path, stage the zone with all current records, including mail, verification and delegated subdomains. Review DNSSEC and registrar DS records as applicable. Move the authoritative nameservers while retaining the VPS destinations and verify website and mail behavior. Schedule the Worker hostname cutover separately. Record the previous nameservers and records. [Cloudflare full DNS setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
- **Aliases and existing services.** Carry forward verified `www` redirects and check existing mail and other subdomains. CFM Follow-up (`care.christfamilyonline.com` and `care-api.christfamilyonline.com`) and Life App (`thelifeapp.christfamilyonline.com`) still depend on the first VPS.

## Site-specific migration requirements

Use this inventory to define the minimum project checks in the migration log. Confirm the current code, data and dependencies before choosing the port. Use the completed WIT Consultancy migration as a reference. Give transactional sites an individual rehearsal and cutover window. Schedule Campus separately after proving its job history and queue transition.

| Original VPS | Payload hostname | Required migration checks beyond common content parity |
| --- | --- | --- |
| `178.105.158.232` | `witconsultancy.org` | Complete. See the pilot migration log for shared R2 mapping, data and version checks, tested rollback, and performance evidence. |
| `178.105.158.232` | `witelectrical.com` | Complete. Cloudflare DNS and the apex Worker route are live. See the migration log for data and media checks, approved source-media exceptions, redirects, and rollback evidence. |
| `178.105.158.232` | `sduinstitute.com` | Complete. See the site log for DNS onboarding, academic content and media, scheduled publishing, and Cloudflare recovery. |
| `178.105.158.232` | `churchpresenter.christdev.com` | Complete. See the site log for licensing, pairing, reconciliation and recovery. The VPS fallback documented at cutover is retired. |
| `2.28.27.67` | `wiltshirerefugeenetwork.org` | Complete. See the site log for forms, submissions, revision and R2 media reconciliation, scheduled publishing, and recovery. |
| `2.28.27.67` | `christdev.com` | Complete. See the site log for the live release, event registrations, Google Calendar integration and schedule monitoring, email, and recovery. |
| `2.28.27.67` | `emosabamukong.com` | Complete. See the site log for the paid-account DNS and R2 move, registration rehearsal, production sign-in, scheduled publishing, and media recovery. |
| `2.28.27.67` | `primetimelawoffice.com` | Complete. The site log records the 12 verified document links, all migrated CMS revisions, contact form validation, scheduled publishing, and the write-gated VPS fallback. |
| `2.28.27.67` | `kinsmenadvocates.com` | Complete. See the site log for the three Caddy redirects, all 106 CMS redirect records, legacy media query handling, revisions, and the VPS fallback. |
| `2.28.27.67` | `abigailabamukong.com` | Verify import counts and permissions for private form submissions, counselor notes, and questionnaires. Test booking availability, confirmed payments, and registration after porting direct MongoDB operations. |
| `2.28.27.67` | `proemail.christdev.com` | Preserve customer, order, license, and activation identifiers used by clients. Run reminder and reconciliation checks against test data. Prove duplicate payment webhooks neither issue duplicate licenses nor resend reminders. |
| `2.28.27.67` | `connectflow.christdev.com` | Verify existing desktop activation and session flows, subscriptions, and release download URLs. Port MongoDB-specific analytics and reconcile usage totals. The audit found an empty local media mount, so trace recorded download locations to their actual store. |
| `2.28.27.67` | `marketplacecm.com` | Preserve the boundary between public media and private verification documents. Test an order from payment through reconciliation, with duplicate callbacks, chat, disputes, and any Redis-backed coordination. |
| `2.28.27.67` | `smartvisioncm.com` | Port direct MongoDB session, progress, and cashout operations. Test exam scoring, progress updates, subscriptions, protected video reads, and payout locking. Preserve the legacy media rewrite. |
| `2.28.27.67` | `academy.christdev.com` | Verify enrolment, MFA, and access to protected lessons. Inventory video source and delivery keys and trace any recorded local media. Test payout schedules, Redis-dependent video job leases, and retries without duplicating payouts. |
| `2.28.27.67` | `skillup.cm` | Preserve the `/en` redirect and locale behavior. Reconcile institutional learning and payments data. Rehearse video delivery, payout and lock behavior, Redis dependencies, and Gotenberg PDF output. |
| `2.28.27.67` | `campus.christdev.com` | The audit found 856,639 `payload-jobs` records and about 452 MB of job document data. Measure D1 import size and time. Reconcile history, in-progress and pending jobs by queue, and prove completed jobs cannot replay. Test Gotenberg, Redis, payments, and concurrent matriculation number allocation. |

Wiltshire, WIT Consultancy, WIT Electrical, and SDU configured the same R2 endpoint and `payload-cms` bucket. Verify each site's object prefixes, original URLs, and access before copying data or changing bucket policy. For transactional sites, document the authoritative source, exact job and webhook handoff, and reconciliation evidence in the repo before cutover.

## References

- [Payload Quickstart with create-payload-app](https://payloadcms.com/docs/getting-started/installation#quickstart-with-create-payload-app)
- [Payload’s official Cloudflare D1 template](https://github.com/payloadcms/payload/tree/3.x/templates/with-cloudflare-d1)
- [Payload SQLite and D1 adapter](https://payloadcms.com/docs/database/sqlite)
- [Payload database migrations](https://payloadcms.com/docs/database/migrations)
- [OpenNext on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
- [Cloudflare D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
