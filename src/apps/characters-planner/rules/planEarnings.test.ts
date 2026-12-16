import { describe, expect, it } from 'vitest'

import { DEFAULT_RATES } from './constants'
import { planEarnings } from './planEarnings'

describe('planEarnings', () => {
  it('plans 85 PD for a character without a streak', () => {
    expect(planEarnings(85, 0, DEFAULT_RATES)).toEqual({
      posts: { months: 7, trainings: 0, challenges: 0, postsPd: 91, totalPd: 91 },
      trainings: { months: 4, trainings: 4, challenges: 0, postsPd: 46, totalPd: 86 },
      challenges: { months: 3, trainings: 3, challenges: 3, postsPd: 33, totalPd: 93 },
    })
  })

  it('continues the streak and drops needless challenges, then trainings', () => {
    const cheapest = { months: 2, trainings: 1, challenges: 0, postsPd: 50, totalPd: 60 }

    expect(planEarnings(60, 12, DEFAULT_RATES)).toEqual({
      posts: { months: 3, trainings: 0, challenges: 0, postsPd: 75, totalPd: 75 },
      trainings: cheapest,
      challenges: cheapest,
    })
  })

  it('jumps from 20 to 25 PD in the 12th month', () => {
    expect(planEarnings(45, 10, DEFAULT_RATES).posts).toMatchObject({ months: 2, postsPd: 45 })
  })

  it('uses the rates set for the character', () => {
    // 10 + 6 + 25 = 41 in the first month.
    expect(planEarnings(41, 0, { training: 6, challenge: 25 }).challenges).toEqual({
      months: 1,
      trainings: 1,
      challenges: 1,
      postsPd: 10,
      totalPd: 41,
    })
  })

  it('needs no time when nothing is missing', () => {
    const nothing = { months: 0, trainings: 0, challenges: 0, postsPd: 0, totalPd: 0 }
    expect(planEarnings(0, 5, DEFAULT_RATES)).toEqual({
      posts: nothing,
      trainings: nothing,
      challenges: nothing,
    })
  })
})
