// Forum rules, checked against the guides on 2026-12-15. `t=N` is the source topic:
// https://mangetsu.jcink.net/index.php?showtopic=N
import type {
  EarningRates,
  EarningVariant,
  HeartCircle,
  Hearts,
  Level,
  Profession,
  ProfessionRank,
  Stat,
  Style,
  StyleRank,
} from './types'

// Every ladder goes from the lowest to the highest rank.
export const LEVELS = ['E', 'D', 'C', 'B', 'A', 'S', 'S+'] as const
export const STYLE_RANKS = ['novice', 'warrior', 'master', 'grandmaster'] as const
export const PROFESSION_RANKS = ['novice', 'adept', 'specialist', 'master', 'grandmaster'] as const

export const STATS = ['strength', 'endurance', 'speed', 'dexterity', 'control'] as const
export const STYLES = [
  'unarmed',
  'bladed',
  'blunt',
  'polearm',
  'chain',
  'ranged',
  'exotic',
  'firearm',
] as const
export const PROFESSIONS = ['medic', 'inventor', 'blacksmith', 'tracker', 'exorcist'] as const

export const EARNING_VARIANTS = ['posts', 'trainings', 'challenges'] as const
export const DEFAULT_EARNING_VARIANT: EarningVariant = 'trainings'

export const STAT_LABELS: Record<Stat, string> = {
  strength: 'Siła',
  endurance: 'Wytrzymałość',
  speed: 'Szybkość',
  dexterity: 'Zręczność',
  control: 'Opanowanie',
}

export const STYLE_LABELS: Record<Style, string> = {
  unarmed: 'Walka wręcz',
  bladed: 'Walka bronią sieczną',
  blunt: 'Walka bronią obuchową',
  polearm: 'Walka bronią drzewcową',
  chain: 'Walka bronią łańcuchową',
  ranged: 'Walka bronią dystansową',
  exotic: 'Walka bronią egzotyczną',
  firearm: 'Walka bronią palną',
}

export const STYLE_RANK_LABELS: Record<StyleRank, string> = {
  novice: 'Nowicjusz',
  warrior: 'Wojownik',
  master: 'Mistrz',
  grandmaster: 'Arcymistrz',
}

export const PROFESSION_LABELS: Record<Profession, string> = {
  medic: 'Medyk',
  inventor: 'Wynalazca',
  blacksmith: 'Kowal',
  tracker: 'Tropiciel',
  exorcist: 'Egzorcysta',
}

export const PROFESSION_RANK_LABELS: Record<ProfessionRank, string> = {
  novice: 'Nowicjusz',
  adept: 'Znawca',
  specialist: 'Specjalista',
  master: 'Mistrz',
  grandmaster: 'Arcymistrz',
}

// Prices in PD, t=39. Stats, styles and professions are bought rank by rank; E is every stat's floor.
export const STAT_COSTS: Record<Level, number> = {
  E: 0,
  D: 15,
  C: 25,
  B: 40,
  A: 60,
  S: 90,
  'S+': 135,
}

export const STYLE_COSTS: Record<StyleRank, number> = {
  novice: 20,
  warrior: 30,
  master: 45,
  grandmaster: 65,
}

export const PROFESSION_COSTS: Record<ProfessionRank, number> = {
  novice: 20,
  adept: 30,
  specialist: 45,
  master: 65,
  grandmaster: 95,
}

// A technique is bought directly at its level, t=39.
export const TECHNIQUE_COSTS: Record<Level, number> = {
  E: 5,
  D: 10,
  C: 15,
  B: 25,
  A: 35,
  S: 55,
  'S+': 75,
}

// t=15
export const MAX_STAT_SPREAD = 2

// t=37
export const MAX_STYLES = 3
export const MAX_GRANDMASTER_STYLES = 1

// The guides set no limit; a single profession is our decision from 2026-12-16.
export const MAX_PROFESSIONS = 1

// Highest technique level allowed by Opanowanie, t=15.
export const CONTROL_TECHNIQUE_LIMITS: Record<Level, Level> = {
  E: 'D',
  D: 'C',
  C: 'B',
  B: 'A',
  A: 'S',
  S: 'S+',
  'S+': 'S+',
}

// PD for 3 story posts in the nth month of an unbroken streak; the last entry repeats, t=41.
export const ACTIVITY_REWARDS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25] as const

// One training (t=141) and one settled challenge (t=44) per month.
export const TRAINING_PD_RANGE = { min: 1, max: 10 } as const
export const CHALLENGE_PD_RANGE = { min: 10, max: 25 } as const

export const DEFAULT_RATES: EarningRates = { training: 10, challenge: 10 }

// Serca Klątw (SK), t=41. Circles go from the weakest VII to the strongest I.
export const HEART_CIRCLES = ['VII', 'VI', 'V', 'IV', 'III', 'II', 'I'] as const

export const EMPTY_HEARTS: Hearts = { VII: 0, VI: 0, V: 0, IV: 0, III: 0, II: 0, I: 0 }

// A training rated at least this many PD also gives one SK VII.
export const TRAINING_HEART_MIN_PD = 6
export const TRAINING_HEART: HeartCircle = 'VII'

// The nth challenge of a character pays one heart: 1–10 SK VII, 11–20 SK VI, …, 31 and on SK IV.
export const CHALLENGES_PER_HEART_TIER = 10
export const CHALLENGE_HEARTS = ['VII', 'VI', 'V', 'IV'] as const satisfies readonly HeartCircle[]
