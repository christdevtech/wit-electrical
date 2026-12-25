import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { Media, User } from '../../src/payload-types'

const origin = 'http://127.0.0.1:8789'

async function request(path: string, init?: RequestInit) {
  const url = new URL(path, origin)
  assert.equal(url.origin, origin, 'The smoke test only supports the local scaffold Worker')
  return fetch(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(30_000) })
}

function expectOK(response: Response) {
  assert.ok(response.ok, `${new URL(response.url).pathname} returned HTTP ${response.status}`)
}

const home = await request('/')
expectOK(home)
assert.ok((await home.text()).includes('Welcome to your new project.'), 'Starter homepage rendered')
console.log('Starter homepage rendered')

const init = await request('/api/users/init')
expectOK(init)
const { initialized } = (await init.json()) as { initialized: boolean }
assert.equal(initialized, false, 'Start the smoke test with a fresh local D1 database')

const setup = await request('/admin')
expectOK(setup)
assert.ok(/Create First User/i.test(await setup.text()), 'First-user setup page rendered')

const fixtureId = randomUUID()
const email = `pilot-${fixtureId}@example.invalid`
const credentials = {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password: `${randomUUID()}-Pilot!` }),
}

const registration = await request('/api/users/first-register', credentials)
expectOK(registration)
const registered = (await registration.json()) as { user: User }
assert.equal(registered.user.email, email)

const login = await request('/api/users/login', credentials)
expectOK(login)
const cookie = login.headers.get('set-cookie')?.split(';')[0]
assert.ok(cookie, 'Login returned a session cookie')
assert.ok(cookie.startsWith('payload-token='), 'Payload session cookie issued')
const headers = { Cookie: cookie }
const session = await request('/api/users/me', { headers })
expectOK(session)
const account = (await session.json()) as { user: User | null }
assert.equal(account.user?.email, email)
const admin = await request('/admin', { headers })
expectOK(admin)
assert.ok((await admin.text()).includes('<title>Dashboard - Payload</title>'), 'Dashboard rendered')
console.log('First-user registration, password login, session and admin dashboard passed')

const filename = `pilot-${fixtureId}.txt`
const fixture = 'WIT Electrical local R2 smoke test\n'
const form = new FormData()
form.set('_payload', JSON.stringify({ alt: 'Local pilot media fixture' }))
form.set('file', new Blob([fixture], { type: 'text/plain' }), filename)

const upload = await request('/api/media', { method: 'POST', headers, body: form })
expectOK(upload)
const { doc } = (await upload.json()) as { doc: Media }
assert.equal(doc.filename, filename)
assert.ok(doc.id)

const media = await request(`/api/media/${doc.id}`)
expectOK(media)
const stored = (await media.json()) as Media
assert.equal(stored.filename, filename)
assert.ok(stored.url)
assert.equal(new URL(stored.url, origin).pathname, `/api/media/file/${filename}`)

const download = await request(stored.url)
expectOK(download)
assert.match(download.headers.get('content-type') ?? '', /^text\/plain\b/)
assert.equal(await download.text(), fixture)
console.log('Media metadata and local R2 upload, public download and exact content passed')

