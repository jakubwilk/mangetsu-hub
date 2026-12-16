'use client'

import { Button, Input } from 'common/components/ui'
import { useId, useState } from 'react'

import {
  CHALLENGE_PD_RANGE,
  type Character,
  type CharacterState,
  evaluateCharacter,
  findNewBlocking,
  LEVELS,
  PROFESSION_LABELS,
  PROFESSION_RANK_LABELS,
  PROFESSION_RANKS,
  PROFESSIONS,
  STAT_LABELS,
  STATS,
  STYLE_LABELS,
  STYLE_RANK_LABELS,
  STYLE_RANKS,
  STYLES,
  TRAINING_PD_RANGE,
} from '../../rules'
import { MAX_CHARACTER_NAME_LENGTH } from '../../utils'
import { NumberField } from '../NumberField'
import { RanksField } from '../RanksField'
import { TechniquesField } from '../TechniquesField'
import { ViolationsAlert } from '../ViolationsAlert'

const MAX_STREAK = 999
const MAX_PD = 99999

interface StartFormProps {
  character: Character
  onSave: (character: Character) => void
  onCancel: () => void
}

const StartForm = ({ character, onSave, onCancel }: StartFormProps) => {
  const nameId = useId()

  const [draft, setDraft] = useState(character)

  const { start, rates } = draft
  // Steps stay as they are now, also when another tab changed them meanwhile.
  const planned = { ...draft, steps: character.steps }
  const conflicts = findNewBlocking(character, planned)
  const { startWarnings } = evaluateCharacter(planned)
  const hasUnnamedTechnique = start.techniques.some(({ name }) => name.trim() === '')
  const canSave = draft.name.trim() !== '' && conflicts.length === 0 && !hasUnnamedTechnique

  const change = (next: Partial<Character>) => setDraft((current) => ({ ...current, ...next }))
  const changeStart = (next: Partial<CharacterState>) => change({ start: { ...start, ...next } })

  const handleSave = () =>
    onSave({
      ...planned,
      name: draft.name.trim(),
      start: {
        ...start,
        techniques: start.techniques.map((t) => ({ ...t, name: t.name.trim() })),
      },
    })

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground text-sm">
        Wpisz, co postać ma teraz. Nowa postać na forum zaczyna z jedną statystyką na D i
        pozostałymi na E oraz z jednym stylem walki i jedną profesją na poziomie Nowicjusza.
      </p>

      <div className="flex flex-col gap-2 sm:max-w-sm">
        <label htmlFor={nameId} className="text-sm font-medium">
          Nazwa postaci
        </label>
        <Input
          id={nameId}
          maxLength={MAX_CHARACTER_NAME_LENGTH}
          value={draft.name}
          onChange={(e) => change({ name: e.currentTarget.value })}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <RanksField
          legend="Statystyki"
          labels={STAT_LABELS}
          ids={STATS}
          ranks={LEVELS}
          value={start.stats}
          onChange={(stats) => changeStart({ stats: { ...start.stats, ...stats } })}
        />
        <RanksField
          legend="Style walki"
          labels={STYLE_LABELS}
          ids={STYLES}
          ranks={STYLE_RANKS}
          rankLabels={STYLE_RANK_LABELS}
          value={start.styles}
          onChange={(styles) => changeStart({ styles })}
          addLabel="Dodaj styl"
        />
        <RanksField
          legend="Profesje"
          labels={PROFESSION_LABELS}
          ids={PROFESSIONS}
          ranks={PROFESSION_RANKS}
          rankLabels={PROFESSION_RANK_LABELS}
          value={start.professions}
          onChange={(professions) => changeStart({ professions })}
          addLabel="Dodaj profesję"
        />
      </div>
      <TechniquesField
        value={start.techniques}
        onChange={(techniques) => changeStart({ techniques })}
        state={start}
      />

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <NumberField
          label="Miesiące aktywności z rzędu"
          value={draft.streak}
          max={MAX_STREAK}
          onChange={(streak) => change({ streak })}
        />
        <NumberField
          label="Posiadane PD"
          value={draft.pd}
          max={MAX_PD}
          onChange={(pd) => change({ pd })}
        />
        <NumberField
          label={`PD za trening (${TRAINING_PD_RANGE.min}–${TRAINING_PD_RANGE.max})`}
          value={rates.training}
          {...TRAINING_PD_RANGE}
          onChange={(training) => change({ rates: { ...rates, training } })}
        />
        <NumberField
          label={`PD za wyzwanie (${CHALLENGE_PD_RANGE.min}–${CHALLENGE_PD_RANGE.max})`}
          value={rates.challenge}
          {...CHALLENGE_PD_RANGE}
          onChange={(challenge) => change({ rates: { ...rates, challenge } })}
        />
      </div>

      <ViolationsAlert
        title="Tej zmiany nie można zapisać"
        messages={conflicts.map(({ stepNumber, message }) => `Krok ${stepNumber}: ${message}`)}
      />
      <ViolationsAlert
        title="Stan startowy odbiega od zasad forum"
        messages={startWarnings.map(({ message }) => message)}
        variant="warning"
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <p className="text-muted-foreground mr-auto text-sm">
          {hasUnnamedTechnique && 'Podaj nazwę każdej techniki.'}
        </p>
        <Button variant="ghost" onClick={onCancel}>
          Anuluj
        </Button>
        <Button onClick={handleSave} disabled={!canSave}>
          Zapisz krok 0
        </Button>
      </div>
    </div>
  )
}

export default StartForm
