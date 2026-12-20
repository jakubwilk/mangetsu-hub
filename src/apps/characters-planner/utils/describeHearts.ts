import { HEART_CIRCLES, type Hearts } from '../rules'

// E.g. "3 × SK VII, 1 × SK VI", or "brak".
export const describeHearts = (hearts: Hearts): string =>
  HEART_CIRCLES.filter((circle) => hearts[circle] > 0)
    .map((circle) => `${hearts[circle]} × SK ${circle}`)
    .join(', ') || 'brak'
