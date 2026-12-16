import { cn } from 'cn'
import { RadioGroup, RadioGroupItem } from 'common/components/ui'
import { useId } from 'react'

import { type Earning, EARNING_VARIANTS, type EarningRates, type EarningVariant } from '../../rules'
import { describeEarning } from '../../utils'

const VARIANT_LABELS: Record<EarningVariant, string> = {
  posts: 'Same posty',
  trainings: 'Posty i treningi',
  challenges: 'Posty, treningi i wyzwania',
}

interface EarningOptionsProps {
  missingPd: number
  earnings: Record<EarningVariant, Earning>
  rates: EarningRates
  value: EarningVariant
  onChange: (value: EarningVariant) => void
}

const EarningOptions = ({ missingPd, earnings, rates, value, onChange }: EarningOptionsProps) => {
  const id = useId()

  return (
    <section className="flex flex-col gap-2">
      <h3 id={id} className="text-sm font-medium">
        Jak zdobyć {missingPd} PD
      </h3>
      <RadioGroup
        aria-labelledby={id}
        value={value}
        onValueChange={(next) => onChange(next as EarningVariant)}
      >
        {EARNING_VARIANTS.map((variant) => (
          <label
            key={variant}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors',
              variant === value ? 'border-primary bg-primary/10' : 'hover:bg-accent/50',
            )}
          >
            <RadioGroupItem value={variant} className="mt-0.5" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium">{VARIANT_LABELS[variant]}</span>
              <span className="text-muted-foreground">{describeEarning(earnings[variant])}</span>
            </span>
            <span className="shrink-0 tabular-nums">{earnings[variant].totalPd} PD</span>
          </label>
        ))}
      </RadioGroup>
      <p className="text-muted-foreground text-xs">
        Przyjęte {rates.training} PD za trening i {rates.challenge} PD za wyzwanie. Zmienisz to w
        kroku 0.
      </p>
    </section>
  )
}

export default EarningOptions
