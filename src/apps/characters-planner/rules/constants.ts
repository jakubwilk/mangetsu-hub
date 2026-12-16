// Forum rules, checked against the guides on 2026-12-15. `t=N` is the source topic:
// https://mangetsu.jcink.net/index.php?showtopic=N
import type {
  EarningRates,
  EarningVariant,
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

// Highest level of a technique based on the style, t=37.
export const STYLE_TECHNIQUE_LIMITS: Record<StyleRank, Level> = {
  novice: 'D',
  warrior: 'B',
  master: 'S',
  grandmaster: 'S+',
}

// Highest level of a profession's technique, t=38. The guide sets none for blacksmiths and inventors.
export const PROFESSION_TECHNIQUE_LIMITS: Partial<
  Record<Profession, Record<ProfessionRank, Level>>
> = {
  medic: { novice: 'D', adept: 'B', specialist: 'S', master: 'S+', grandmaster: 'S+' },
  exorcist: { novice: 'D', adept: 'B', specialist: 'S', master: 'S+', grandmaster: 'S+' },
  tracker: { novice: 'D', adept: 'B', specialist: 'A', master: 'S+', grandmaster: 'S+' },
}

// PD for 3 story posts in the nth month of an unbroken streak; the last entry repeats, t=41.
export const ACTIVITY_REWARDS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25] as const

// One training (t=141) and one settled challenge (t=44) per month.
export const TRAINING_PD_RANGE = { min: 1, max: 10 } as const
export const CHALLENGE_PD_RANGE = { min: 10, max: 25 } as const

export const DEFAULT_RATES: EarningRates = { training: 10, challenge: 10 }
