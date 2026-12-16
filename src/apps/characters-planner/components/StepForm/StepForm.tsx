'use client'

import { Button } from 'common/components/ui'
import { useState } from 'react'

import {
  type Character,
  evaluateCharacter,
  findNewBlocking,
  LEVELS,
  PROFESSION_COSTS,
  PROFESSION_LABELS,
  PROFESSION_RANK_LABELS,
  PROFESSION_RANKS,
  PROFESSIONS,
  STAT_COSTS,
  STAT_LABELS,
  STATS,
  type Step,
  STYLE_COSTS,
  STYLE_LABELS,
  STYLE_RANK_LABELS,
  STYLE_RANKS,
  STYLES,
} from '../../rules'
import { withStep } from '../../utils'
import { RanksField } from '../RanksField'
import { StepCosts } from '../StepCosts'
import { TechniquesField } from '../TechniquesField'
import { ViolationsAlert } from '../ViolationsAlert'

interface StepFormProps {
  character: Character
  step: Step
  onSave: (step: Step) => void
  onCancel: () => void
}

const StepForm = ({ character, step, onSave, onCancel }: StepFormProps) => {
  const [draft, setDraft] = useState(step)

  const planned = withStep(character, draft)
  const index = planned.steps.findIndex(({ id }) => id === draft.id)
  const { steps } = evaluateCharacter(planned)
  const evaluation = steps[index]!
  const from = index === 0 ? character.start : steps[index - 1]!.state

  const conflicts = findNewBlocking(character, planned)
  const hasUnnamedTechnique = draft.techniques.some(({ name }) => name.trim() === '')
  const canSave = evaluation.cost > 0 && conflicts.length === 0 && !hasUnnamedTechnique

  const change = (next: Partial<Step>) => setDraft((current) => ({ ...current, ...next }))

  const handleSave = () =>
    onSave({
      ...draft,
      techniques: draft.techniques.map((t) => ({ ...t, name: t.name.trim() })),
    })

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-3">
        <RanksField
          legend="Statystyki"
          labels={STAT_LABELS}
          ids={STATS}
          ranks={LEVELS}
          value={draft.stats}
          onChange={(stats) => change({ stats })}
          upgrade={{ from: from.stats, costs: STAT_COSTS }}
        />
        <RanksField
          legend="Style walki"
          labels={STYLE_LABELS}
          ids={STYLES}
          ranks={STYLE_RANKS}
          rankLabels={STYLE_RANK_LABELS}
          value={draft.styles}
          onChange={(styles) => change({ styles })}
          upgrade={{ from: from.styles, costs: STYLE_COSTS }}
          addLabel="Dodaj styl"
        />
        <RanksField
          legend="Profesje"
          labels={PROFESSION_LABELS}
          ids={PROFESSIONS}
          ranks={PROFESSION_RANKS}
          rankLabels={PROFESSION_RANK_LABELS}
          value={draft.professions}
          onChange={(professions) => change({ professions })}
          upgrade={{ from: from.professions, costs: PROFESSION_COSTS }}
          addLabel="Dodaj profesję"
        />
      </div>
      <TechniquesField
        value={draft.techniques}
        onChange={(techniques) => change({ techniques })}
        state={evaluation.state}
        showCosts
      />

      <ViolationsAlert
        title="Tej zmiany nie można zapisać"
        messages={conflicts.map(({ stepNumber, message }) => `Krok ${stepNumber}: ${message}`)}
      />
      <ViolationsAlert
        title="Wyjątek od zasad z wcześniejszych kroków"
        messages={evaluation.warnings.map(({ message }) => message)}
        variant="warning"
      />

      {evaluation.cost > 0 && (
        <StepCosts
          evaluation={evaluation}
          rates={character.rates}
          variant={draft.earningVariant}
          onVariantChange={(earningVariant) => change({ earningVariant })}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <p className="text-muted-foreground mr-auto text-sm">
          {evaluation.cost === 0 && 'Wybierz, co postać ma rozwinąć w tym kroku.'}
          {hasUnnamedTechnique && 'Podaj nazwę każdej techniki.'}
        </p>
        <Button variant="ghost" onClick={onCancel}>
          Anuluj
        </Button>
        <Button onClick={handleSave} disabled={!canSave}>
          Zapisz krok
        </Button>
      </div>
    </div>
  )
}

export default StepForm
