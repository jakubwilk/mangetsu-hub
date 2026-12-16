import type { EarningVariant, StepEvaluation } from '../../rules'
import { listPurchases } from '../../utils'

interface StepCostsProps {
  evaluation: StepEvaluation
  variant: EarningVariant
}

const StepCosts = ({ evaluation, variant }: StepCostsProps) => {
  const { purchases, cost, missingPd, earnings, pdAfter } = evaluation
  const ownedPd = pdAfter + cost - earnings[variant].totalPd

  return (
    <div className="flex flex-1 flex-col gap-1.5 text-sm">
      {listPurchases(purchases).map((row) => (
        <div key={row.key} className="flex justify-between gap-4">
          <span className="min-w-0 break-words">{row.label}</span>
          <span className="shrink-0 tabular-nums">{row.cost} PD</span>
        </div>
      ))}
      {/* Pinned to the bottom, so totals of steps standing side by side line up. */}
      <div className="mt-auto flex justify-between gap-4 border-t pt-1.5 font-medium text-white">
        <span>Razem</span>
        <span className="shrink-0 tabular-nums">{cost} PD</span>
      </div>
      <p className="text-muted-foreground">
        Masz {ownedPd} PD, {missingPd > 0 ? `brakuje ${missingPd} PD.` : 'to wystarczy.'}
      </p>
    </div>
  )
}

export default StepCosts
