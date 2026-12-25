import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'

export const defaultShareImage = {
  url: new URL('/wit-electrical-share.png', getServerSideURL()).href,
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'WIT Electrical logo',
}

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: 'WIT Electrical – Powering Your World Safely and Smartly',
  images: [defaultShareImage],
  siteName: 'WIT Electrical',
  title: 'WIT Electrical',
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => ({
  ...defaultOpenGraph,
  ...og,
  images: og?.images ?? defaultOpenGraph.images,
})
