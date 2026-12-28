import { publicHtmlInvalidation } from './plugins/publicHtmlInvalidation'
import fs from 'node:fs'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { r2Storage } from '@payloadcms/storage-r2'

import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Services } from './collections/Services'
import { Users } from './collections/Users'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { ArchiveHero } from './ArchiveHero/config'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { Staff } from './collections/Staff'
import { Partnerships } from './collections/Partnerships'
import { createCloudflareImageProcessor } from './media/cloudflareImages'
import { runScheduledPublishing } from './jobs/runScheduledPublishing'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const isBuild = process.env.WIT_NEXT_BUILD === '1'
const migrationState = process.env.WIT_MIGRATION_STATE
const migrationPersistence = migrationState ? { path: path.join(migrationState, 'v3') } : undefined
const isCLI = process.argv.some((value) => {
  try {
    return fs.realpathSync(value).endsWith(path.join('payload', 'bin.js'))
  } catch {
    return false
  }
})
const useLocalBindings = isCLI || isBuild || process.env.NODE_ENV !== 'production'
const cloudflare = useLocalBindings
  ? await import(/* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`).then(
      ({ getPlatformProxy }) =>
        getPlatformProxy({
          environment: process.env.CLOUDFLARE_ENV,
          remoteBindings: false,
          persist: isBuild ? false : migrationPersistence,
        }),
    )
  : await getCloudflareContext({ async: true })

export default buildConfig({
  admin: {
    components: {
      beforeLogin: ['@/components/BeforeLogin'],
      beforeDashboard: ['@/components/BeforeDashboard'],
      graphics: {
        Icon: '@/graphics/Icon',
        Logo: '@/graphics/Logo',
      },
    },
    meta: {
      title: 'Dashboard',
      icons: [
        {
          url: '/favicon.png',
        },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: sqliteD1Adapter({
    binding: cloudflare.env.D1,
    idType: 'uuid',
    blocksAsJSON: true,
    push: false,
  }),
  collections: [Pages, Posts, Services, Media, Categories, Users, Staff, Partnerships],
  cors: [getServerSideURL()].filter(Boolean),
  globals: [Header, Footer, ArchiveHero],
  plugins: [
    publicHtmlInvalidation,
    ...plugins,
    r2Storage({
      bucket: cloudflare.env.R2,
      collections: { media: { prefix: 'wit-electrical-media' } },
    }),
  ],
  secret: cloudflare.env.PAYLOAD_SECRET || process.env.PAYLOAD_SECRET || '',
  auth: { passwordHashIterations: 100_000 },
  sharp: createCloudflareImageProcessor(() => cloudflare.env.IMAGES),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  endpoints: [runScheduledPublishing],
  jobs: {
    access: { run: () => false },
    tasks: [],
  },
})



