import { cn } from 'cn'
import { Button, Input } from 'common/components/ui'
import { Plus, Trash2 } from 'lucide-react'

import { type Level, LEVELS, type Technique, TECHNIQUE_COSTS } from '../../rules'
import { RankSelect } from '../RankSelect'

const MAX_NAME_LENGTH = 80
const ROW = 'grid grid-cols-[1fr_8rem_--spacing(8)] gap-2'

interface TechniquesFieldProps {
  value: Technique[]
  onChange: (value: Technique[]) => void
  // Techniques the character already has; entries in `value` with their ids raise them.
  owned?: Technique[]
  showCosts?: boolean
}

const TechniquesField = ({ value, onChange, owned = [], showCosts }: TechniquesFieldProps) => {
  const ownedIds = new Set(owned.map(({ id }) => id))
  const added = value.filter(({ id }) => !ownedIds.has(id))
  const raisable = owned.filter(({ level }) => level !== LEVELS.at(-1))

  const levelOption = (level: Level) => ({
    value: level,
    label: showCosts ? `${level} (${TECHNIQUE_COSTS[level]} PD)` : level,
  })
  const levelOptions = LEVELS.map(levelOption)
  const raiseOptions = ({ level }: Technique) => [
    { value: level, label: `${level} (bez zmian)` },
    ...LEVELS.slice(LEVELS.indexOf(level) + 1).map(levelOption),
  ]

  // A target at or below the owned level, e.g. after an earlier step was edited, changes nothing.
  const raisedLevel = (technique: Technique) => {
    const target = value.find(({ id }) => id === technique.id)?.level
    return target && LEVELS.indexOf(target) > LEVELS.indexOf(technique.level)
      ? target
      : technique.level
  }

  const update = (id: string, change: Partial<Technique>) =>
    onChange(
      value.map((technique) => (technique.id === id ? { ...technique, ...change } : technique)),
    )

  const handleRaise = (technique: Technique, level: Level) => {
    const others = value.filter(({ id }) => id !== technique.id)
    onChange(level === technique.level ? others : [...others, { ...technique, level }])
  }

  const handleAdd = () => onChange([...value, { id: crypto.randomUUID(), name: '', level: 'E' }])

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Techniki</legend>
      {raisable.length + added.length > 0 && (
        <div className={cn(ROW, 'text-muted-foreground text-sm')}>
          <span>Nazwa</span>
          <span>Ranga</span>
        </div>
      )}
      {raisable.map((technique) => (
        <div key={technique.id} className={ROW}>
          <span className="self-center truncate text-sm" title={technique.name}>
            {technique.name}
          </span>
          <RankSelect
            label={`Ranga techniki ${technique.name}`}
            value={raisedLevel(technique)}
            options={raiseOptions(technique)}
            onChange={(level) => level && handleRaise(technique, level)}
          />
        </div>
      ))}
      {added.map((technique) => (
        <div key={technique.id} className={ROW}>
          <Input
            aria-label="Nazwa techniki"
            placeholder="Nazwa techniki"
            maxLength={MAX_NAME_LENGTH}
            value={technique.name}
            onChange={(e) => update(technique.id, { name: e.currentTarget.value })}
          />
          <RankSelect
            label="Ranga techniki"
            value={technique.level}
            options={levelOptions}
            onChange={(level) => level && update(technique.id, { level })}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Usuń technikę"
            onClick={() => onChange(value.filter(({ id }) => id !== technique.id))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button variant="outline" className="w-fit" onClick={handleAdd}>
        <Plus />
        Dodaj technikę
      </Button>
    </fieldset>
  )
}

export default TechniquesField
