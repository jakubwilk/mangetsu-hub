'use client'

import { Button } from 'common/components/ui'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import {
  type Character,
  DEFAULT_EARNING_VARIANT,
  evaluateCharacter,
  findNewBlocking,
  type Step,
} from '../../rules'
import { charactersStore } from '../../store'
import { describeMissingStart, withStep } from '../../utils'
import { ConfirmDeleteModal } from '../ConfirmDeleteModal'
import { StartCard } from '../StartCard'
import { StartFormModal } from '../StartFormModal'
import { StepCard } from '../StepCard'
import { StepFormModal } from '../StepFormModal'
import { ViolationsAlert } from '../ViolationsAlert'

const START = 'start'

const createStep = (): Step => ({
  id: crypto.randomUUID(),
  stats: {},
  styles: {},
  professions: {},
  techniques: [],
  earningVariant: DEFAULT_EARNING_VARIANT,
})

interface PlanTimelineProps {
  character: Character
}

const PlanTimeline = ({ character }: PlanTimelineProps) => {
  const startIncomplete = describeMissingStart(character.start) !== null

  // Id of the edited step or START; a new character starts with filling in step 0.
  const [editing, setEditing] = useState<string | null>(
    startIncomplete && character.steps.length === 0 ? START : null,
  )
  const [newStep, setNewStep] = useState<Step | null>(null)
  const [deletedId, setDeletedId] = useState<string | null>(null)

  const { id, steps, rates } = character
  const evaluation = evaluateCharacter(character)
  // Undefined also when another tab has removed the edited step, which closes the form.
  const formStep = newStep ?? steps.find((step) => step.id === editing)

  const deletedIndex = steps.findIndex((step) => step.id === deletedId)
  const deleteConflicts =
    deletedIndex === -1
      ? []
      : findNewBlocking(character, {
          ...character,
          steps: steps.filter((step) => step.id !== deletedId),
        })

  const closeForms = () => {
    setEditing(null)
    setNewStep(null)
  }

  const handleStartSave = ({ name, start, streak, pd, rates: newRates }: Character) => {
    const saved = charactersStore.update(id, (current) => ({
      ...current,
      name,
      start,
      streak,
      pd,
      rates: newRates,
    }))
    if (saved) closeForms()
  }

  const handleStepSave = (step: Step) => {
    if (charactersStore.update(id, (current) => withStep(current, step))) closeForms()
  }

  const handleDelete = () => {
    charactersStore.update(id, (current) => ({
      ...current,
      steps: current.steps.filter((step) => step.id !== deletedId),
    }))
    setDeletedId(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <StartCard
        character={character}
        warnings={evaluation.startWarnings}
        onEdit={() => setEditing(START)}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-4">
        {steps.map((step, index) => (
          <StepCard
            key={step.id}
            number={index + 1}
            evaluation={evaluation.steps[index]!}
            rates={rates}
            variant={step.earningVariant}
            done={step.done === true}
            onVariantChange={(earningVariant) =>
              charactersStore.update(id, (current) =>
                withStep(current, { ...step, earningVariant }),
              )
            }
            onDoneChange={(done) =>
              charactersStore.update(id, (current) => withStep(current, { ...step, done }))
            }
            onEdit={() => setEditing(step.id)}
            onDelete={() => setDeletedId(step.id)}
          />
        ))}
        <Button
          variant="outline"
          className="row-span-4 h-auto min-h-32 rounded-xl border-dashed"
          disabled={startIncomplete}
          onClick={() => setNewStep(createStep())}
        >
          <Plus />
          {startIncomplete ? 'Najpierw uzupełnij krok 0' : 'Dodaj krok'}
        </Button>
      </div>

      {editing === START && (
        <StartFormModal character={character} onSave={handleStartSave} onClose={closeForms} />
      )}
      {formStep && (
        <StepFormModal
          character={character}
          step={formStep}
          onSave={handleStepSave}
          onClose={closeForms}
        />
      )}

      <ConfirmDeleteModal
        open={deletedIndex !== -1}
        title={`Usuń krok ${deletedIndex + 1}`}
        description="Następne kroki zostaną przeliczone bez niego."
        disabled={deleteConflicts.length > 0}
        onClose={() => setDeletedId(null)}
        onConfirm={handleDelete}
      >
        <ViolationsAlert
          title="Bez tego kroku plan złamie zasady"
          messages={deleteConflicts.map(
            // Numbers as the player sees them now, before the step is gone.
            ({ stepNumber, message }) =>
              `Krok ${stepNumber > deletedIndex ? stepNumber + 1 : stepNumber}: ${message}`,
          )}
        />
      </ConfirmDeleteModal>
    </div>
  )
}

export default PlanTimeline
