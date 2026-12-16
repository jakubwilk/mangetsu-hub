import {
  CONTROL_TECHNIQUE_LIMITS,
  LEVELS,
  MAX_GRANDMASTER_STYLES,
  MAX_STAT_SPREAD,
  MAX_STYLES,
  PROFESSION_LABELS,
  PROFESSION_RANK_LABELS,
  PROFESSION_TECHNIQUE_LIMITS,
  STAT_LABELS,
  STATS,
  STYLE_LABELS,
  STYLE_RANK_LABELS,
  STYLE_TECHNIQUE_LIMITS,
} from './constants'
import type { CharacterState, Level, Technique, TechniqueSource, Violation } from './types'

const levelIndex = (level: Level) => LEVELS.indexOf(level)

// Checked per stat, so that one inherited exception doesn't let another stat break the rule too.
const statSpreadViolations = ({ stats }: CharacterState): Violation[] => {
  const lowest = Math.min(...Object.values(stats).map(levelIndex))
  return STATS.map((stat) => ({
    key: `stat-spread:${stat}`,
    excess: levelIndex(stats[stat]) - lowest - MAX_STAT_SPREAD,
    message: `${STAT_LABELS[stat]} (${stats[stat]}) może przewyższać najniższą statystykę (${LEVELS[lowest]}) najwyżej o ${MAX_STAT_SPREAD} poziomy.`,
  }))
}

const styleViolations = ({ styles }: CharacterState): Violation[] => {
  const ranks = Object.values(styles)
  return [
    {
      key: 'style-count',
      excess: ranks.length - MAX_STYLES,
      message: `Postać może rozwijać najwyżej ${MAX_STYLES} style walki.`,
    },
    {
      key: 'style-grandmasters',
      excess: ranks.filter((rank) => rank === 'grandmaster').length - MAX_GRANDMASTER_STYLES,
      message: 'Arcymistrzem można zostać tylko w jednym stylu walki.',
    },
  ]
}

const controlViolation = ({ stats }: CharacterState, { id, name, level }: Technique): Violation => {
  const limit = CONTROL_TECHNIQUE_LIMITS[stats.control]
  return {
    key: `technique-control:${id}`,
    excess: levelIndex(level) - levelIndex(limit),
    message: `Technika „${name}” (${level}) wymaga wyższego Opanowania: ${stats.control} pozwala najwyżej na ${limit}.`,
  }
}

// What the style or profession behind a technique allows; no `limit` means the character lacks it.
const describeSource = (
  { styles, professions }: CharacterState,
  source: Exclude<TechniqueSource, { type: 'own' }>,
): { owner: string; rank?: string; limit?: Level } => {
  if (source.type === 'style') {
    const owner = `stylu „${STYLE_LABELS[source.id]}”`
    const rank = styles[source.id]
    return rank
      ? { owner, rank: STYLE_RANK_LABELS[rank], limit: STYLE_TECHNIQUE_LIMITS[rank] }
      : { owner }
  }

  const owner = `profesji „${PROFESSION_LABELS[source.id]}”`
  const rank = professions[source.id]
  if (!rank) return { owner }
  const limit = PROFESSION_TECHNIQUE_LIMITS[source.id]?.[rank] ?? 'S+'
  return { owner, rank: PROFESSION_RANK_LABELS[rank], limit }
}

const sourceViolations = (
  state: CharacterState,
  { id, name, level, source }: Technique,
): Violation[] => {
  if (source.type === 'own') return []

  const { owner, rank, limit } = describeSource(state, source)
  return [
    {
      key: `technique-source:${id}`,
      excess: levelIndex(level) - (limit ? levelIndex(limit) : -1),
      message: limit
        ? `Technika „${name}” (${level}) przekracza poziom ${owner}: ${rank} pozwala najwyżej na ${limit}.`
        : `Technika „${name}” wymaga ${owner}, a postać jeszcze tego nie ma.`,
    },
  ]
}

export const findViolations = (state: CharacterState): Violation[] =>
  [
    ...statSpreadViolations(state),
    ...styleViolations(state),
    ...state.techniques.flatMap((technique) => [
      controlViolation(state, technique),
      ...sourceViolations(state, technique),
    ]),
  ].filter(({ excess }) => excess > 0)
