import {
  CONTROL_TECHNIQUE_LIMITS,
  LEVELS,
  MAX_GRANDMASTER_STYLES,
  MAX_PROFESSIONS,
  MAX_STAT_SPREAD,
  MAX_STYLES,
  STAT_LABELS,
  STATS,
} from './constants'
import type { CharacterState, Level, Technique, Violation } from './types'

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

const professionViolation = ({ professions }: CharacterState): Violation => ({
  key: 'profession-count',
  excess: Object.keys(professions).length - MAX_PROFESSIONS,
  message: 'Postać może mieć tylko jedną profesję.',
})

const controlViolation = ({ stats }: CharacterState, { id, name, level }: Technique): Violation => {
  const limit = CONTROL_TECHNIQUE_LIMITS[stats.control]
  return {
    key: `technique-control:${id}`,
    excess: levelIndex(level) - levelIndex(limit),
    message: `Technika „${name}” (${level}) wymaga wyższego Opanowania: ${stats.control} pozwala najwyżej na ${limit}.`,
  }
}

export const findViolations = (state: CharacterState): Violation[] =>
  [
    ...statSpreadViolations(state),
    ...styleViolations(state),
    professionViolation(state),
    ...state.techniques.map((technique) => controlViolation(state, technique)),
  ].filter(({ excess }) => excess > 0)
