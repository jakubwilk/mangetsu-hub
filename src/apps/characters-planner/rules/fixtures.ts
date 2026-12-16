import { DEFAULT_EARNING_VARIANT, DEFAULT_RATES } from './constants'
import type { Character, CharacterState, Step, Technique } from './types'

// Test builders: a fresh forum character with Siła as the free D, a tracker fighting unarmed.
export const buildState = ({
  stats,
  ...overrides
}: Partial<Omit<CharacterState, 'stats'>> & {
  stats?: Partial<CharacterState['stats']>
} = {}): CharacterState => ({
  stats: { strength: 'D', endurance: 'E', speed: 'E', dexterity: 'E', control: 'E', ...stats },
  styles: { unarmed: 'novice' },
  professions: { tracker: 'novice' },
  techniques: [],
  ...overrides,
})

export const buildStep = (overrides: Partial<Step> = {}): Step => ({
  id: 'step',
  stats: {},
  styles: {},
  professions: {},
  techniques: [],
  earningVariant: DEFAULT_EARNING_VARIANT,
  ...overrides,
})

export const buildTechnique = (overrides: Partial<Technique> = {}): Technique => ({
  id: 'technique',
  name: 'Cios',
  level: 'D',
  source: { type: 'own' },
  ...overrides,
})

export const buildCharacter = (overrides: Partial<Character> = {}): Character => ({
  id: 'character',
  name: 'Yuji',
  start: buildState(),
  streak: 0,
  pd: 0,
  rates: DEFAULT_RATES,
  steps: [],
  ...overrides,
})
