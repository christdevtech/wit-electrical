import type { Service } from '@/payload-types'
import { Card, type CardStyle } from '@/components/Card'

type Props = { service: Service; style: CardStyle }

export function ServiceCard({ service, style }: Props) {
  return <Card doc={service} relationTo="services" style={style} />
}
