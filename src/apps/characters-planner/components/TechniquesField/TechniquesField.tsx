import { Button, Input } from 'common/components/ui'
import { Plus, Trash2 } from 'lucide-react'

import {
  type CharacterState,
  LEVELS,
  type Profession,
  PROFESSION_LABELS,
  type Style,
  STYLE_LABELS,
  type Technique,
  TECHNIQUE_COSTS,
  type TechniqueSource,
} from '../../rules'
import { RankSelect } from '../RankSelect'

const MAX_NAME_LENGTH = 80

const sourceKey = (source: TechniqueSource) =>
  source.type === 'own' ? source.type : `${source.type}:${source.id}`

const sourceLabel = (source: TechniqueSource) => {
  if (source.type === 'style') return STYLE_LABELS[source.id]
  if (source.type === 'profession') return `Profesja: ${PROFESSION_LABELS[source.id]}`
  return 'Własna, shikigami, bariera'
}

interface TechniquesFieldProps {
  value: Technique[]
  onChange: (value: Technique[]) => void
  // Styles and professions a technique can be based on.
  state: CharacterState
  showCosts?: boolean
}

const TechniquesField = ({ value, onChange, state, showCosts }: TechniquesFieldProps) => {
  const sources: TechniqueSource[] = [
    { type: 'own' },
    ...(Object.keys(state.styles) as Style[]).map((id) => ({ type: 'style' as const, id })),
    ...(Object.keys(state.professions) as Profession[]).map((id) => ({
      type: 'profession' as const,
      id,
    })),
  ]

  const levelOptions = LEVELS.map((level) => ({
    value: level,
    label: showCosts ? `${level} (${TECHNIQUE_COSTS[level]} PD)` : level,
  }))

  // A source the character lost stays on its technique's list, next to the warning about it.
  const sourcesFor = (technique: Technique) =>
    sources.some((source) => sourceKey(source) === sourceKey(technique.source))
      ? sources
      : [...sources, technique.source]

  const update = (id: string, change: Partial<Technique>) =>
    onChange(
      value.map((technique) => (technique.id === id ? { ...technique, ...change } : technique)),
    )

  const handleAdd = () =>
    onChange([...value, { id: crypto.randomUUID(), name: '', level: 'E', source: { type: 'own' } }])

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Techniki</legend>
      {value.map((technique) => (
        <div
          key={technique.id}
          className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border p-2 sm:grid-cols-[2fr_1fr_2fr_auto] sm:border-0 sm:p-0"
        >
          <Input
            aria-label="Nazwa techniki"
            placeholder="Nazwa techniki"
            maxLength={MAX_NAME_LENGTH}
            value={technique.name}
            onChange={(e) => update(technique.id, { name: e.currentTarget.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Usuń technikę"
            className="sm:order-last"
            onClick={() => onChange(value.filter(({ id }) => id !== technique.id))}
          >
            <Trash2 />
          </Button>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <RankSelect
              label="Poziom techniki"
              value={technique.level}
              options={levelOptions}
              onChange={(level) => level && update(technique.id, { level })}
            />
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <RankSelect
              label="Na czym bazuje technika"
              value={sourceKey(technique.source)}
              options={sourcesFor(technique).map((source) => ({
                value: sourceKey(source),
                label: sourceLabel(source),
              }))}
              onChange={(key) => {
                const source = sourcesFor(technique).find((s) => sourceKey(s) === key)
                if (source) update(technique.id, { source })
              }}
            />
          </div>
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
