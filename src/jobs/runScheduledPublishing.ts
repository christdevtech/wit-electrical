import { timingSafeEqual } from 'node:crypto'
import type { Endpoint } from 'payload'

export const scheduledPublishingPath = '/_wit/run-scheduled-publishing'

export const runScheduledPublishing: Endpoint = {
  path: scheduledPublishingPath,
  method: 'post',
  handler: async (req) => {
    const secret = process.env.CRON_SECRET
    if (!secret) {
      return new Response(null, { status: 404 })
    }
    const expected = Buffer.from(`Bearer ${secret}`)
    const provided = Buffer.from(req.headers.get('authorization') ?? '')
    if (provided.length !== expected.length || !timingSafeEqual(expected, provided)) {
      return new Response(null, { status: 401 })
    }

    await req.payload.jobs.run({
      req,
      limit: 10,
      where: { taskSlug: { equals: 'schedulePublish' } },
      overrideAccess: true,
    })
    return new Response(null, { status: 204 })
  },
}

