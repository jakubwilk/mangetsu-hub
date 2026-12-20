import { notifyError } from 'common/utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { type Character, EMPTY_HEARTS } from '../rules'
import { charactersStore } from './charactersStore'

vi.mock('common/utils', () => ({ notifyError: vi.fn() }))

const KEY = 'mangetsu:characters-planner:characters'

const storage = new Map<string, string>()
const setItem = vi.fn((key: string, value: string) => void storage.set(key, value))
globalThis.localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem,
} as unknown as Storage

// The node environment has no window; the store needs it only for `storage` events.
const browser = new EventTarget()
vi.stubGlobal('window', browser)

const stored = () => JSON.parse(storage.get(KEY)!) as Character[]
const shown = () => charactersStore.getSnapshot().characters.map(({ name }) => name)

describe('charactersStore', () => {
  beforeEach(() => {
    storage.clear()
    vi.clearAllMocks()
    charactersStore.init()
  })

  it('creates, updates and removes characters', () => {
    const id = charactersStore.create('Yuji')!
    charactersStore.create('Nobara')
    expect(stored().map(({ name }) => name)).toEqual(['Yuji', 'Nobara'])

    expect(charactersStore.update(id, (c) => ({ ...c, streak: 3 }))).toBe(true)
    expect(stored()[0]).toMatchObject({ id, name: 'Yuji', streak: 3 })

    expect(charactersStore.remove(id)).toBe(true)
    expect(shown()).toEqual(['Nobara'])
  })

  it('keeps changes made meanwhile in another tab', () => {
    const id = charactersStore.create('Yuji')!
    const other = { ...stored()[0]!, id: 'other', name: 'Nobara' }
    storage.set(KEY, JSON.stringify([...stored(), other]))

    charactersStore.update(id, (c) => ({ ...c, name: 'Itadori' }))

    expect(stored().map(({ name }) => name)).toEqual(['Itadori', 'Nobara'])
  })

  it('refreshes when another tab writes, only while someone listens', () => {
    const emitStorage = () =>
      browser.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }))
    charactersStore.create('Yuji')
    const renamed = JSON.stringify([{ ...stored()[0]!, name: 'Itadori' }])
    const listener = vi.fn()
    const unsubscribe = charactersStore.subscribe(listener)

    storage.set(KEY, renamed)
    emitStorage()
    expect(shown()).toEqual(['Itadori'])
    expect(listener).toHaveBeenCalledOnce()

    unsubscribe()
    storage.set(KEY, '[]')
    emitStorage()
    expect(shown()).toEqual(['Itadori'])
  })

  it.each(['{broken', '{}', 'null', '[{"id":"x","name":"Bez stanu"}]', '[null]'])(
    'treats unusable data as no characters: %s',
    (raw) => {
      storage.set(KEY, raw)
      charactersStore.init()
      expect(charactersStore.getSnapshot()).toEqual({ loaded: true, characters: [] })
    },
  )

  it('shows a save from before Serca Klątw and fills them in on its next write', () => {
    charactersStore.create('Yuji')
    const old: Partial<Character> = { ...stored()[0]! }
    delete old.hearts
    delete old.challengesDone
    storage.set(KEY, JSON.stringify([old]))
    charactersStore.init()

    expect(charactersStore.getSnapshot().characters).toEqual([
      expect.objectContaining({ name: 'Yuji', challengesDone: 0, hearts: EMPTY_HEARTS }),
    ])

    charactersStore.update(old.id!, (c) => ({ ...c, streak: 2 }))
    expect(stored()[0]).toMatchObject({ streak: 2, challengesDone: 0, hearts: EMPTY_HEARTS })
  })

  it('keeps unusable records when others are created, updated and removed', () => {
    const unusable = { id: 'old', name: 'Stary format' }
    storage.set(KEY, JSON.stringify([unusable, null]))

    const id = charactersStore.create('Yuji')!
    charactersStore.update(id, (c) => ({ ...c, name: 'Itadori' }))
    expect(shown()).toEqual(['Itadori'])
    expect(stored()).toEqual([unusable, null, expect.objectContaining({ id })])

    charactersStore.remove(id)
    expect(stored()).toEqual([unusable, null])
  })

  it('reports a failed write and keeps the last saved state', () => {
    const id = charactersStore.create('Yuji')!
    setItem.mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(charactersStore.update(id, (c) => ({ ...c, name: 'Itadori' }))).toBe(false)
    expect(charactersStore.create('Nobara')).toBeNull()
    setItem.mockImplementation((key, value) => void storage.set(key, value))

    expect(shown()).toEqual(['Yuji'])
    expect(notifyError).toHaveBeenCalledTimes(2)
  })

  it('refuses to update a character removed in another tab', () => {
    const id = charactersStore.create('Yuji')!
    storage.set(KEY, '[]')

    expect(charactersStore.update(id, (c) => c)).toBe(false)
    expect(shown()).toEqual([])
    expect(notifyError).toHaveBeenCalledOnce()
  })
})
