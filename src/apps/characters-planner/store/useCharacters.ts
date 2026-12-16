import { useEffect, useSyncExternalStore } from 'react'

import { charactersStore } from './charactersStore'

export const useCharacters = () => {
  const snapshot = useSyncExternalStore(
    charactersStore.subscribe,
    charactersStore.getSnapshot,
    charactersStore.getServerSnapshot,
  )

  useEffect(() => {
    charactersStore.init()
  }, [])

  return snapshot
}
