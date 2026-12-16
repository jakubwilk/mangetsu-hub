'use client'

import { useState } from 'react'

import {
  type Character,
  evaluateCharacter,
  findNewBlocking,
  LEVELS,
  MAX_PROFESSIONS,
  MAX_STYLES,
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
import { describeMonths, withStep } from '../../utils'
import { EarningOptions } from '../EarningOptions'
import { PlanFormModal } from '../PlanFormModal'
import { RanksField } from '../RanksField'
import { StepCosts } from '../StepCosts'
import { TechniquesField } from '../TechniquesField'
import { ViolationsAlert } from '../ViolationsAlert'

interface StepFormModalProps {
  character: Character
  step: Step
  onSave: (step: Step) => void
  onClose: () => void
}

const StepFormModal = ({ character, step, onSave, onClose }: StepFormModalProps) => {
  const [draft, setDraft] = useState(step)

  const planned = withStep(character, draft)
  const index = planned.steps.findIndex(({ id }) => id === draft.id)
  const { steps } = evaluateCharacter(planned)
  const evaluation = steps[index]!
  const from = index === 0 ? character.start : steps[index - 1]!.state

  const conflicts = findNewBlocking(character, planned)
  const hasUnnamedTechnique = draft.techniques.some(({ name }) => name.trim() === '')
  const canSave = evaluation.cost > 0 && conflicts.length === 0 && !hasUnnamedTechnique

  const hint =
    evaluation.cost === 0
      ? 'Wybierz, co postać ma rozwinąć w tym kroku.'
      : hasUnnamedTechnique && 'Podaj nazwę każdej techniki.'

  const change = (next: Partial<Step>) => setDraft((current) => ({ ...current, ...next }))

  const handleSave = () =>
    onSave({
      ...draft,
      techniques: draft.techniques.map((t) => ({ ...t, name: t.name.trim() })),
    })

  return (
    <PlanFormModal
      title={`Krok ${index + 1}`}
      hint={hint}
      saveLabel="Zapisz krok"
      canSave={canSave}
      onSave={handleSave}
      onClose={onClose}
    >
      <div className="grid gap-6 md:grid-cols-2">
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
          limit={MAX_STYLES}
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
          limit={MAX_PROFESSIONS}
        />
        <TechniquesField
          value={draft.techniques}
          onChange={(techniques) => change({ techniques })}
          showCosts
        />
      </div>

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
        <div className="grid items-start gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <StepCosts evaluation={evaluation} variant={draft.earningVariant} />
            <p className="text-sm">
              Po kroku: {evaluation.pdAfter} PD, ciąg aktywności{' '}
              {describeMonths(evaluation.streakAfter)}.
            </p>
          </div>
          {evaluation.missingPd > 0 && (
            <EarningOptions
              missingPd={evaluation.missingPd}
              earnings={evaluation.earnings}
              rates={character.rates}
              value={draft.earningVariant}
              onChange={(earningVariant) => change({ earningVariant })}
            />
          )}
        </div>
      )}
    </PlanFormModal>
  )
}

export default StepFormModal
