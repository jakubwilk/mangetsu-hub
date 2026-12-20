'use client'

import { Input } from 'common/components/ui'
import { useId, useState } from 'react'

import {
  CHALLENGE_PD_RANGE,
  type Character,
  type CharacterState,
  evaluateCharacter,
  findNewBlocking,
  HEART_CIRCLES,
  LEVELS,
  MAX_PROFESSIONS,
  MAX_STYLES,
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
  TRAINING_HEART,
  TRAINING_HEART_MIN_PD,
  TRAINING_PD_RANGE,
} from '../../rules'
import { describeMissingStart, MAX_CHARACTER_NAME_LENGTH } from '../../utils'
import { NumberField } from '../NumberField'
import { PlanFormModal } from '../PlanFormModal'
import { RanksField } from '../RanksField'
import { TechniquesField } from '../TechniquesField'
import { ViolationsAlert } from '../ViolationsAlert'

const MAX_STREAK = 999
const MAX_PD = 99999
const MAX_HEARTS = 999
const MAX_CHALLENGES = 999

interface StartFormModalProps {
  character: Character
  onSave: (character: Character) => void
  onClose: () => void
}

const StartFormModal = ({ character, onSave, onClose }: StartFormModalProps) => {
  const nameId = useId()

  const [draft, setDraft] = useState(character)

  const { start, rates, hearts } = draft
  // Steps stay as they are now, also when another tab changed them meanwhile.
  const planned = { ...draft, steps: character.steps }
  const conflicts = findNewBlocking(character, planned)
  const { startWarnings } = evaluateCharacter(planned)
  const hasUnnamedTechnique = start.techniques.some(({ name }) => name.trim() === '')
  const missingStart = describeMissingStart(start)
  const canSave =
    draft.name.trim() !== '' && !missingStart && conflicts.length === 0 && !hasUnnamedTechnique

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
    <PlanFormModal
      title="Krok 0: stan startowy"
      description="Wpisz, co postać ma teraz. Nowa postać na forum zaczyna z jedną statystyką na D i pozostałymi na E oraz z jednym stylem walki i jedną profesją na poziomie Nowicjusza."
      hint={missingStart ?? (hasUnnamedTechnique && 'Podaj nazwę każdej techniki.')}
      saveLabel="Zapisz krok 0"
      canSave={canSave}
      onSave={handleSave}
      onClose={onClose}
    >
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

      <div className="grid gap-6 md:grid-cols-2">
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
          limit={MAX_STYLES}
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
          limit={MAX_PROFESSIONS}
        />
        <TechniquesField
          value={start.techniques}
          onChange={(techniques) => changeStart({ techniques })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
          description={`Ocena, jakiej się spodziewasz. Od ${TRAINING_HEART_MIN_PD} PD trening daje też 1 × SK ${TRAINING_HEART}.`}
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
        <NumberField
          label="Ukończone wyzwania"
          description="Ile wyzwań postać ma już za sobą. Od tego zależy Serce za kolejne: 1–10 SK VII, 11–20 SK VI, 21–30 SK V, dalej SK IV."
          value={draft.challengesDone}
          max={MAX_CHALLENGES}
          onChange={(challengesDone) => change({ challengesDone })}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Posiadane Serca Klątw</legend>
        <p className="text-muted-foreground text-xs">
          Kolejne kroki dodają serca z planowanych treningów i wyzwań. Misji, eventów i wydatków
          planer nie liczy.
        </p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
          {HEART_CIRCLES.map((circle) => (
            <NumberField
              key={circle}
              label={`SK ${circle}`}
              value={hearts[circle]}
              max={MAX_HEARTS}
              onChange={(count) => change({ hearts: { ...hearts, [circle]: count } })}
            />
          ))}
        </div>
      </fieldset>

      <ViolationsAlert
        title="Tej zmiany nie można zapisać"
        messages={conflicts.map(({ stepNumber, message }) => `Krok ${stepNumber}: ${message}`)}
      />
      <ViolationsAlert
        title="Stan startowy odbiega od zasad forum"
        messages={startWarnings.map(({ message }) => message)}
        variant="warning"
      />
    </PlanFormModal>
  )
}

export default StartFormModal
