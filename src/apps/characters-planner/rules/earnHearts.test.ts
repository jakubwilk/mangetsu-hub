import { describe, expect, it } from 'vitest'

import { EMPTY_HEARTS } from './constants'
import { earnHearts } from './earnHearts'
import type { Earning } from './types'

const earning = (trainings: number, challenges: number): Earning => ({
  months: Math.max(trainings, challenges),
  trainings,
  challenges,
  postsPd: 0,
  totalPd: 0,
})

describe('earnHearts', () => {
  it('gives an SK VII for each training rated at least 6 PD', () => {
    expect(earnHearts(earning(3, 0), 0, { training: 6, challenge: 10 })).toEqual({
      ...EMPTY_HEARTS,
      VII: 3,
    })
    expect(earnHearts(earning(3, 0), 0, { training: 5, challenge: 10 })).toEqual(EMPTY_HEARTS)
  })

  it('pays each challenge by its number in the character’s history', () => {
    expect(earnHearts(earning(0, 2), 9, { training: 1, challenge: 10 })).toEqual({
      ...EMPTY_HEARTS,
      VII: 1,
      VI: 1,
    })
  })

  it('stops raising the challenge reward at SK IV', () => {
    expect(earnHearts(earning(0, 3), 29, { training: 1, challenge: 10 })).toEqual({
      ...EMPTY_HEARTS,
      V: 1,
      IV: 2,
    })
  })
})
