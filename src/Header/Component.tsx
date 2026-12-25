import { HeaderClient } from './Component.client'
import { getCachedGlobal } from '@/utilities/getGlobals'

export async function Header({ whatsapp }: { whatsapp?: string }) {
  const headerData = await getCachedGlobal('header', 1)()
  return <HeaderClient data={headerData} whatsapp={whatsapp} />
}
