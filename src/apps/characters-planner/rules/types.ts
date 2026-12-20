import type {
  EARNING_VARIANTS,
  HEART_CIRCLES,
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
export type HeartCircle = (typeof HEART_CIRCLES)[number]

// Count of Serca Klątw (SK) per circle.
export type Hearts = Record<HeartCircle, number>

// What the player does each month: posts only, posts + trainings, or posts + trainings + challenges.
export type EarningVariant = (typeof EARNING_VARIANTS)[number]

export interface Technique {
  id: string
  name: string
  level: Level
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
  // An owned technique's id raises it to `level`; any other id is a new technique.
  techniques: Technique[]
  earningVariant: EarningVariant
  // Marked by the player once the step is played out; changes nothing in the numbers.
  done?: boolean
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
  hearts: Hearts
  // Challenges already behind the character; the next one's number sets its heart.
  challengesDone: number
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
  techniques: { technique: Technique; from?: Level; cost: number }[]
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
  heartsEarned: Hearts
  heartsAfter: Hearts
  blocking: Violation[]
  warnings: Violation[]
}

export interface CharacterEvaluation {
  startWarnings: Violation[]
  steps: StepEvaluation[]
}
