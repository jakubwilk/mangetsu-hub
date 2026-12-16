import type { Earning } from '../rules'
import { plural } from './plural'

export const describeMonths = (months: number) =>
  plural(months, ['miesiąc', 'miesiące', 'miesięcy'])

// E.g. "4 miesiące po 3 posty, 4 treningi, 2 wyzwania".
export const describeEarning = ({ months, trainings, challenges }: Earning): string =>
  [
    `${describeMonths(months)} po 3 posty`,
    trainings > 0 && plural(trainings, ['trening', 'treningi', 'treningów']),
    challenges > 0 && plural(challenges, ['wyzwanie', 'wyzwania', 'wyzwań']),
  ]
    .filter(Boolean)
    .join(', ')
