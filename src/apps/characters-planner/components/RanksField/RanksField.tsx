import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from 'common/components/ui'

import { upgradeCost } from '../../rules'
import { RankSelect } from '../RankSelect'

type Ranks<Id extends string, Rank extends string> = Partial<Record<Id, Rank>>

interface RanksFieldProps<Id extends string, Rank extends string> {
  legend: string
  labels: Record<Id, string>
  ids: readonly Id[]
  ranks: readonly Rank[]
  rankLabels?: Record<Rank, string>
  value: Ranks<Id, Rank>
  onChange: (value: Ranks<Id, Rank>) => void
  // In a step: what the character has and what each rank costs. Without it, any rank can be picked.
  upgrade?: { from: Ranks<Id, Rank>; costs: Record<Rank, number> }
  // With it, only owned or picked items are listed and the rest can be added.
  addLabel?: string
  // How many items the character may have; nothing more can be added once it is reached.
  limit?: number
}

const RanksField = <Id extends string, Rank extends string>({
  legend,
  labels,
  ids,
  ranks,
  rankLabels,
  value,
  onChange,
  upgrade,
  addLabel,
  limit,
}: RanksFieldProps<Id, Rank>) => {
  const listed = addLabel ? ids.filter((id) => value[id] || upgrade?.from[id]) : ids
  const isFull = limit !== undefined && listed.length >= limit
  const addable = isFull ? [] : ids.filter((id) => !listed.includes(id))

  const rankLabel = (rank: Rank) => rankLabels?.[rank] ?? rank

  const optionsFor = (id: Id) => {
    if (!upgrade) return ranks.map((rank) => ({ value: rank, label: rankLabel(rank) }))

    return ranks
      .map((rank) => ({ rank, cost: upgradeCost(ranks, upgrade.costs, upgrade.from[id], rank) }))
      .filter(({ cost }) => cost > 0)
      .map(({ rank, cost }) => ({ value: rank, label: `${rankLabel(rank)} (+${cost} PD)` }))
  }

  const emptyLabelFor = (id: Id) => {
    const from = upgrade?.from[id]
    if (from) return `${rankLabel(from)}, bez zmian`
    return addLabel && 'Usuń z listy'
  }

  const setRank = (id: Id, rank: Rank | undefined) => {
    const next = { ...value }
    if (rank) next[id] = rank
    else delete next[id]
    onChange(next)
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">
        {legend}
        {limit !== undefined && ` (${listed.length}/${limit})`}
      </legend>
      {listed.map((id) => {
        const options = optionsFor(id)
        return (
          <div
            key={id}
            // Named ranks with a price are too long to share a row with the label.
            className={rankLabels ? 'flex flex-col gap-1' : 'grid grid-cols-2 items-center gap-3'}
          >
            <span className="text-muted-foreground text-sm">{labels[id]}</span>
            <RankSelect
              label={labels[id]}
              // A target reached by an earlier step is no longer on the list.
              value={options.find((option) => option.value === value[id])?.value}
              options={options}
              emptyLabel={emptyLabelFor(id)}
              onChange={(rank) => setRank(id, rank)}
            />
          </div>
        )
      })}
      {addLabel && addable.length > 0 && (
        <Select value="" onValueChange={(id) => id && setRank(id as Id, ranks[0])}>
          <SelectTrigger aria-label={addLabel} className="w-full">
            <SelectValue placeholder={addLabel} />
          </SelectTrigger>
          <SelectContent>
            {addable.map((id) => (
              <SelectItem key={id} value={id}>
                {labels[id]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </fieldset>
  )
}

export default RanksField
