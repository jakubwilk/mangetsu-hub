import { HEART_CIRCLES, type StepEvaluation } from '../../rules'
import { describeHearts, describeMonths } from '../../utils'

interface StepOutcomeProps {
  evaluation: StepEvaluation
}

const StepOutcome = ({
  evaluation: { pdAfter, streakAfter, heartsEarned, heartsAfter },
}: StepOutcomeProps) => {
  const earnedAny = HEART_CIRCLES.some((circle) => heartsEarned[circle] > 0)

  return (
    <div className="flex flex-col gap-1 text-sm">
      <p>
        Po kroku: {pdAfter} PD, ciąg aktywności {describeMonths(streakAfter)}.
      </p>
      <p>
        Serca Klątw: {describeHearts(heartsAfter)}
        {earnedAny && (
          <span className="text-muted-foreground">
            {' '}
            (w tym kroku {describeHearts(heartsEarned)})
          </span>
        )}
        .
      </p>
    </div>
  )
}

export default StepOutcome
