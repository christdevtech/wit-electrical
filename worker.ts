async function getApp() {
  // @ts-ignore OpenNext generates this module at build time.
  return (await import('./.open-next/worker.js')).default
}

type ElectricalEnv = CloudflareEnv & {
  CRON_SECRET?: string
  NEXT_PUBLIC_SERVER_URL?: string
  WIT_PRODUCTION?: '1'
  WIT_REHEARSAL?: '1'
}

async function writesEnabled(env: ElectricalEnv) {
  if (env.WIT_PRODUCTION !== '1') return true
  const enabled = await env.D1.prepare(
    "SELECT data = 'true' AS enabled FROM payload_kv WHERE key = ?",
  ).bind('wit-electrical:production-write-enabled').first<number>('enabled')
  return enabled === 1
}

export default {
  async fetch(request, env, ctx) {
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
    // Only the protected candidate host may issue an admin login while writes are paused.
    const url = new URL(request.url)
    const candidateLogin =
      url.hostname === 'wit-electrical-cloudflare.wit-link-worker.workers.dev' &&
      request.method === 'POST' &&
      url.pathname === '/api/users/login'
    if (!safe && !candidateLogin && !(await writesEnabled(env))) {
      return new Response('Publishing and submissions will resume shortly.', {
        status: 503,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
      })
    }
    const original = await (await getApp()).fetch(request, env, ctx)
    const response = new Response(original.body, original)
    response.headers.set('X-WIT-Platform', 'cloudflare')
    if (env.WIT_REHEARSAL === '1') response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return response
  },

  async scheduled(_event, env, ctx) {
    if (!env.CRON_SECRET || !env.NEXT_PUBLIC_SERVER_URL || !(await writesEnabled(env))) return
    const url = new URL('/api/_wit/run-scheduled-publishing', env.NEXT_PUBLIC_SERVER_URL)
    const response = await (await getApp()).fetch(new Request(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.CRON_SECRET },
    }), env, ctx)
    await response.body?.cancel()
    if (response.status !== 204) throw new Error('Scheduled publishing returned ' + response.status)
  },
} satisfies ExportedHandler<ElectricalEnv>

