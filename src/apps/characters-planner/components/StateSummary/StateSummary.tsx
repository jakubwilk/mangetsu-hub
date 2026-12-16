import { Badge } from 'common/components/ui'

import {
  type CharacterState,
  type Profession,
  PROFESSION_LABELS,
  PROFESSION_RANK_LABELS,
  STAT_LABELS,
  STATS,
  type Style,
  STYLE_LABELS,
  STYLE_RANK_LABELS,
} from '../../rules'

interface StateSummaryProps {
  state: CharacterState
}

const StateSummary = ({ state: { stats, styles, professions, techniques } }: StateSummaryProps) => {
  const groups = [
    { label: 'Statystyki', items: STATS.map((id) => `${STAT_LABELS[id]} ${stats[id]}`) },
    {
      label: 'Style walki',
      items: (Object.keys(styles) as Style[]).map(
        (id) => `${STYLE_LABELS[id]}: ${STYLE_RANK_LABELS[styles[id]!]}`,
      ),
    },
    {
      label: 'Profesje',
      items: (Object.keys(professions) as Profession[]).map(
        (id) => `${PROFESSION_LABELS[id]}: ${PROFESSION_RANK_LABELS[professions[id]!]}`,
      ),
    },
    { label: 'Techniki', items: techniques.map(({ name, level }) => `${name} (${level})`) },
  ]

  return (
    <dl className="flex flex-col gap-3">
      {groups.map(({ label, items }) => (
        <div key={label} className="flex flex-col gap-1.5 sm:flex-row sm:gap-3">
          <dt className="text-muted-foreground w-24 shrink-0 text-sm">{label}</dt>
          <dd className="flex min-w-0 flex-wrap gap-1.5">
            {items.length === 0 && <span className="text-sm">brak</span>}
            {items.map((item, index) => (
              <Badge
                // Techniques may share a name and level.
                key={`${item}-${index}`}
                variant="secondary"
                className="h-auto max-w-full whitespace-normal"
              >
                {item}
              </Badge>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default StateSummary
