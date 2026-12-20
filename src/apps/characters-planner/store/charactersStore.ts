import { notifyError } from 'common/utils'

import { type Character, DEFAULT_RATES, EMPTY_HEARTS, evaluateCharacter } from '../rules'

// Characters live only in this browser, by design — there is no table or API behind them.
const CHARACTERS_KEY = 'mangetsu:characters-planner:characters'

interface StoreSnapshot {
  // False until localStorage is read, so a page can tell "loading" from "no such character".
  loaded: boolean
  characters: Character[]
}

const SERVER_SNAPSHOT: StoreSnapshot = { loaded: false, characters: [] }

let snapshot = SERVER_SNAPSHOT
const listeners = new Set<() => void>()

// Fields added after the first release; older saves get them on their next write.
type AddedField = 'hearts' | 'challengesDone'
type StoredCharacter = Omit<Character, AddedField> & Partial<Pick<Character, AddedField>>

const withDefaults = (character: StoredCharacter): Character => ({
  hearts: EMPTY_HEARTS,
  challengesDone: 0,
  ...character,
})

// A record the rules can't evaluate would crash the page that shows it.
const isUsable = (record: unknown): record is StoredCharacter => {
  try {
    const character = withDefaults(record as StoredCharacter)
    evaluateCharacter(character)
    return typeof character.id === 'string' && typeof character.name === 'string'
  } catch {
    return false
  }
}

const hasId = (record: unknown, id: string): record is StoredCharacter =>
  isUsable(record) && record.id === id

const show = (records: unknown[]) => {
  snapshot = { loaded: true, characters: records.filter(isUsable).map(withDefaults) }
  listeners.forEach((l) => l())
}

// Unusable records are included, so that saving never erases the only copy of a character.
const readRecords = (): unknown[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CHARACTERS_KEY) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

const refresh = () => show(readRecords())

const handleStorage = ({ key }: StorageEvent) => {
  // `null` means the whole storage was cleared.
  if (key === CHARACTERS_KEY || key === null) refresh()
}

const save = (records: unknown[]): boolean => {
  try {
    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(records))
  } catch {
    notifyError('Nie udało się zapisać postaci w przeglądarce. Sprawdź, czy ma wolne miejsce.')
    return false
  }
  show(records)
  return true
}

// Every change starts from what is stored now, so another tab's edits survive.
export const charactersStore = {
  subscribe: (listener: () => void) => {
    if (listeners.size === 0) window.addEventListener('storage', handleStorage)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
    }
  },

  getSnapshot: () => snapshot,

  getServerSnapshot: () => SERVER_SNAPSHOT,

  init: refresh,

  // Returns the new character's id, or null when the browser refused to store it.
  create: (name: string): string | null => {
    const character: Character = {
      id: crypto.randomUUID(),
      name,
      start: {
        stats: { strength: 'E', endurance: 'E', speed: 'E', dexterity: 'E', control: 'E' },
        styles: {},
        professions: {},
        techniques: [],
      },
      streak: 0,
      pd: 0,
      hearts: EMPTY_HEARTS,
      challengesDone: 0,
      rates: DEFAULT_RATES,
      steps: [],
    }
    return save([...readRecords(), character]) ? character.id : null
  },

  update: (id: string, change: (character: Character) => Character): boolean => {
    const records = readRecords()
    if (!records.some((record) => hasId(record, id))) {
      notifyError('Tej postaci już nie ma w przeglądarce.')
      show(records)
      return false
    }
    return save(
      records.map((record) => (hasId(record, id) ? change(withDefaults(record)) : record)),
    )
  },

  remove: (id: string): boolean => save(readRecords().filter((record) => !hasId(record, id))),
}
