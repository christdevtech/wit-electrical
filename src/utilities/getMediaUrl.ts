export const getMediaUrl = (url: string | null | undefined, cacheTag?: string | null): string => {
  if (!url || !cacheTag) return url ?? ''

  const absolute = /^https?:\/\//.test(url)
  const parsed = new URL(url, 'https://witelectrical.com')
  parsed.searchParams.set('v', cacheTag)

  return absolute ? parsed.href : parsed.pathname + parsed.search + parsed.hash
}
