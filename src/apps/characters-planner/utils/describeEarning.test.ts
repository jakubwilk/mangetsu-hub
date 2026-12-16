import { describe, expect, it } from 'vitest'

import { describeEarning } from './describeEarning'
import { plural } from './plural'

const earning = { months: 0, trainings: 0, challenges: 0, postsPd: 0, totalPd: 0 }

describe('plural', () => {
  it.each([
    [1, '1 trening'],
    [2, '2 treningi'],
    [5, '5 treningów'],
    [12, '12 treningów'],
    [22, '22 treningi'],
    [0, '0 treningów'],
  ])('declines %i', (count, expected) => {
    expect(plural(count, ['trening', 'treningi', 'treningów'])).toBe(expected)
  })
})

describe('describeEarning', () => {
  it('lists everything the variant needs', () => {
    expect(describeEarning({ ...earning, months: 4, trainings: 3, challenges: 2 })).toBe(
      '4 miesiące po 3 posty, 3 treningi, 2 wyzwania',
    )
  })

  it('leaves out what is not needed', () => {
    expect(describeEarning({ ...earning, months: 7 })).toBe('7 miesięcy po 3 posty')
  })
})
