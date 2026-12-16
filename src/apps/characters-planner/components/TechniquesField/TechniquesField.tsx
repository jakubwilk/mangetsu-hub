import { cn } from 'cn'
import { Button, Input } from 'common/components/ui'
import { Plus, Trash2 } from 'lucide-react'

import { LEVELS, type Technique, TECHNIQUE_COSTS } from '../../rules'
import { RankSelect } from '../RankSelect'

const MAX_NAME_LENGTH = 80
const ROW = 'grid grid-cols-[1fr_8rem_--spacing(8)] gap-2'

interface TechniquesFieldProps {
  value: Technique[]
  onChange: (value: Technique[]) => void
  showCosts?: boolean
}

const TechniquesField = ({ value, onChange, showCosts }: TechniquesFieldProps) => {
  const levelOptions = LEVELS.map((level) => ({
    value: level,
    label: showCosts ? `${level} (${TECHNIQUE_COSTS[level]} PD)` : level,
  }))

  const update = (id: string, change: Partial<Technique>) =>
    onChange(
      value.map((technique) => (technique.id === id ? { ...technique, ...change } : technique)),
    )

  const handleAdd = () => onChange([...value, { id: crypto.randomUUID(), name: '', level: 'E' }])

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Techniki</legend>
      {value.length > 0 && (
        <div className={cn(ROW, 'text-muted-foreground text-sm')}>
          <span>Nazwa</span>
          <span>Ranga</span>
        </div>
      )}
      {value.map((technique) => (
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
