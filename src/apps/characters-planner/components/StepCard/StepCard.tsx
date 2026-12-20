import { cn } from 'cn'
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from 'common/components/ui'
import { ChevronRight, Pencil, Trash2 } from 'lucide-react'

import type { EarningRates, EarningVariant, StepEvaluation } from '../../rules'
import { EarningOptions } from '../EarningOptions'
import { StateSummary } from '../StateSummary'
import { StepCosts } from '../StepCosts'
import { StepOutcome } from '../StepOutcome'
import { ViolationsAlert } from '../ViolationsAlert'

interface StepCardProps {
  number: number
  evaluation: StepEvaluation
  rates: EarningRates
  variant: EarningVariant
  done: boolean
  onVariantChange: (variant: EarningVariant) => void
  onDoneChange: (done: boolean) => void
  onEdit: () => void
  onDelete: () => void
}

const StepCard = ({
  number,
  evaluation,
  rates,
  variant,
  done,
  onVariantChange,
  onDoneChange,
  onEdit,
  onDelete,
}: StepCardProps) => (
  // Shares its four rows with the other steps in the grid, so the same sections line up.
  <Card className={cn('row-span-4 grid grid-rows-subgrid', done && 'ring-primary/70 ring-2')}>
    <CardHeader>
      <CardTitle>Krok {number}</CardTitle>
      <CardAction className="flex items-center gap-1">
        <label className="text-muted-foreground mr-2 flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={done} onCheckedChange={(checked) => onDoneChange(checked === true)} />
          Zrealizowany
        </label>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <Pencil />
          Edytuj
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Usuń krok ${number}`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      <ViolationsAlert
        title="Krok łamie zasady forum"
        messages={evaluation.blocking.map(({ message }) => message)}
      />
      <ViolationsAlert
        title="Wyjątek od zasad z wcześniejszych kroków"
        messages={evaluation.warnings.map(({ message }) => message)}
        variant="warning"
      />
      <StepCosts evaluation={evaluation} variant={variant} />
    </CardContent>
    {/* Stays in place when empty, because it holds its row. */}
    <CardContent>
      {evaluation.missingPd > 0 && (
        <EarningOptions
          missingPd={evaluation.missingPd}
          earnings={evaluation.earnings}
          rates={rates}
          value={variant}
          onChange={onVariantChange}
        />
      )}
    </CardContent>
    <CardContent className="flex flex-col gap-4">
      <StepOutcome evaluation={evaluation} />
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="group -ml-2">
            <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
            Postać po tym kroku
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3">
          <StateSummary state={evaluation.state} />
        </CollapsibleContent>
      </Collapsible>
    </CardContent>
  </Card>
)

export default StepCard
