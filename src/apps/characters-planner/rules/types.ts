import type {
  EARNING_VARIANTS,
  LEVELS,
  PROFESSION_RANKS,
  PROFESSIONS,
  STATS,
  STYLE_RANKS,
  STYLES,
} from './constants'

export type Level = (typeof LEVELS)[number]
export type Stat = (typeof STATS)[number]
export type Style = (typeof STYLES)[number]
export type StyleRank = (typeof STYLE_RANKS)[number]
export type Profession = (typeof PROFESSIONS)[number]
export type ProfessionRank = (typeof PROFESSION_RANKS)[number]

// What the player does each month: posts only, posts + trainings, or posts + trainings + challenges.
export type EarningVariant = (typeof EARNING_VARIANTS)[number]

// `own` covers everything not tied to a style or profession, including shikigami and barriers.
export type TechniqueSource =
  { type: 'own' } | { type: 'style'; id: Style } | { type: 'profession'; id: Profession }

export interface Technique {
  id: string
  name: string
  level: Level
  source: TechniqueSource
}

export interface CharacterState {
  stats: Record<Stat, Level>
  styles: Partial<Record<Style, StyleRank>>
  professions: Partial<Record<Profession, ProfessionRank>>
  techniques: Technique[]
}

// Ranks are targets, not increments, so editing an earlier step changes only this step's price.
export interface Step {
  id: string
  stats: Partial<Record<Stat, Level>>
  styles: Partial<Record<Style, StyleRank>>
  professions: Partial<Record<Profession, ProfessionRank>>
  techniques: Technique[]
  earningVariant: EarningVariant
}

// Assumed PD for a single training and a single challenge.
export interface EarningRates {
  training: number
  challenge: number
}

export interface Character {
  id: string
  name: string
  start: CharacterState
  // Unbroken months of activity already behind the character.
  streak: number
  pd: number
  rates: EarningRates
  steps: Step[]
}

export interface Upgrade<Id extends string, Rank extends string> {
  id: Id
  from: Rank | undefined
  to: Rank
  cost: number
}

export interface Purchases {
  stats: Upgrade<Stat, Level>[]
  styles: Upgrade<Style, StyleRank>[]
  professions: Upgrade<Profession, ProfessionRank>[]
  techniques: { technique: Technique; cost: number }[]
}

export interface Violation {
  // Identifies the broken rule across steps, so a step can be compared with the previous one.
  key: string
  excess: number
  message: string
}

export interface Conflict {
  stepNumber: number
  message: string
}

export interface Earning {
  months: number
  trainings: number
  challenges: number
  postsPd: number
  totalPd: number
}

export interface StepEvaluation {
  state: CharacterState
  purchases: Purchases
  cost: number
  missingPd: number
  earnings: Record<EarningVariant, Earning>
  pdAfter: number
  streakAfter: number
  blocking: Violation[]
  warnings: Violation[]
}

export interface CharacterEvaluation {
  startWarnings: Violation[]
  steps: StepEvaluation[]
}
