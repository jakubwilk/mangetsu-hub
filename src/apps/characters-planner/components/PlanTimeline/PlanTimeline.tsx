'use client'

import { Button, Card, CardContent, CardHeader, CardTitle } from 'common/components/ui'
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
import { withStep } from '../../utils'
import { ConfirmDeleteModal } from '../ConfirmDeleteModal'
import { StartCard } from '../StartCard'
import { StepCard } from '../StepCard'
import { StepForm } from '../StepForm'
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
  // Id of the edited step or START; without any steps the player is still filling in step 0.
  const [editing, setEditing] = useState<string | null>(character.steps.length === 0 ? START : null)
  const [newStep, setNewStep] = useState<Step | null>(null)
  const [deletedId, setDeletedId] = useState<string | null>(null)

  const { id, steps, rates } = character
  const evaluation = evaluateCharacter(character)
  // The edited step may be gone, removed in another tab.
  const isEditing = editing === START || steps.some((step) => step.id === editing)
  const locked = isEditing || newStep !== null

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

  const renderForm = (step: Step, number: number) => (
    <Card key={step.id}>
      <CardHeader>
        <CardTitle>Krok {number}</CardTitle>
      </CardHeader>
      <CardContent>
        <StepForm character={character} step={step} onSave={handleStepSave} onCancel={closeForms} />
      </CardContent>
    </Card>
  )

  return (
    <div className="flex flex-col gap-4">
      <StartCard
        character={character}
        warnings={evaluation.startWarnings}
        editing={editing === START}
        locked={locked}
        onEdit={() => setEditing(START)}
        onCancel={closeForms}
        onSave={handleStartSave}
      />

      {steps.map((step, index) =>
        editing === step.id ? (
          renderForm(step, index + 1)
        ) : (
          <StepCard
            key={step.id}
            number={index + 1}
            evaluation={evaluation.steps[index]!}
            rates={rates}
            variant={step.earningVariant}
            locked={locked}
            onVariantChange={(earningVariant) =>
              charactersStore.update(id, (current) =>
                withStep(current, { ...step, earningVariant }),
              )
            }
            onEdit={() => setEditing(step.id)}
            onDelete={() => setDeletedId(step.id)}
          />
        ),
      )}

      {newStep && renderForm(newStep, steps.length + 1)}

      {!locked && (
        <Button variant="outline" className="w-full" onClick={() => setNewStep(createStep())}>
          <Plus />
          Dodaj krok
        </Button>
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
