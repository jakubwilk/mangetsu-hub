import {
  PROFESSION_LABELS,
  PROFESSION_RANK_LABELS,
  type Purchases,
  STAT_LABELS,
  STYLE_LABELS,
  STYLE_RANK_LABELS,
  type Upgrade,
} from '../rules'

export interface PurchaseRow {
  key: string
  label: string
  cost: number
}

const upgradeRow = <Id extends string, Rank extends string>(
  { id, from, to, cost }: Upgrade<Id, Rank>,
  labels: Record<Id, string>,
  rankLabels?: Record<Rank, string>,
): PurchaseRow => {
  const rankLabel = (rank: Rank) => rankLabels?.[rank] ?? rank
  return {
    key: id,
    label: `${labels[id]}: ${from ? `${rankLabel(from)} → ` : ''}${rankLabel(to)}`,
    cost,
  }
}

export const listPurchases = (purchases: Purchases): PurchaseRow[] => [
  ...purchases.stats.map((u) => upgradeRow(u, STAT_LABELS)),
  ...purchases.styles.map((u) => upgradeRow(u, STYLE_LABELS, STYLE_RANK_LABELS)),
  ...purchases.professions.map((u) => upgradeRow(u, PROFESSION_LABELS, PROFESSION_RANK_LABELS)),
  ...purchases.techniques.map(({ technique, from, cost }) => ({
    key: technique.id,
    label: from
      ? `Technika „${technique.name}”: ${from} → ${technique.level}`
      : `Technika „${technique.name}” (${technique.level})`,
    cost,
  })),
]
