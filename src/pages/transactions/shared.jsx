import { Badge } from '../../components/ui'
import { TX_STATUS, txStatusLabel } from '../../utils/constants'
import { effectiveStatus } from '../../utils/format'

export function TxStatusBadge({ tx }) {
  const status = effectiveStatus(tx)
  const tone = TX_STATUS[status]?.tone ?? 'neutral'
  return <Badge tone={tone}>{txStatusLabel(status, tx.type)}</Badge>
}
