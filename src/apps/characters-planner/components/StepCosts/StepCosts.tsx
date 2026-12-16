import type { EarningRates, EarningVariant, StepEvaluation } from '../../rules'
import { describeMonths, listPurchases } from '../../utils'
import { EarningOptions } from '../EarningOptions'

interface StepCostsProps {
  evaluation: StepEvaluation
  rates: EarningRates
  variant: EarningVariant
  onVariantChange: (variant: EarningVariant) => void
}

const StepCosts = ({ evaluation, rates, variant, onVariantChange }: StepCostsProps) => {
  const { purchases, cost, missingPd, earnings, pdAfter, streakAfter } = evaluation
  const ownedPd = pdAfter + cost - earnings[variant].totalPd

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5 text-sm">
        {listPurchases(purchases).map((row) => (
          <div key={row.key} className="flex justify-between gap-4">
            <span className="min-w-0 break-words">{row.label}</span>
            <span className="shrink-0 tabular-nums">{row.cost} PD</span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t pt-1.5 font-medium text-white">
          <span>Razem</span>
          <span className="shrink-0 tabular-nums">{cost} PD</span>
        </div>
        <p className="text-muted-foreground">
          Masz {ownedPd} PD, {missingPd > 0 ? `brakuje ${missingPd} PD.` : 'to wystarczy.'}
        </p>
      </div>

      {missingPd > 0 && (
        <EarningOptions
          missingPd={missingPd}
          earnings={earnings}
          rates={rates}
          value={variant}
          onChange={onVariantChange}
        />
      )}

      <p className="text-sm">
        Po kroku: {pdAfter} PD, ciąg aktywności {describeMonths(streakAfter)}.
      </p>
    </div>
  )
}

export default StepCosts
