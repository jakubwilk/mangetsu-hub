import type { ReactNode } from 'react'

import { CharactersList } from '../components'

interface CharactersPlannerPageProps {
  // The hub header composes other modules, so src/app renders it.
  header: ReactNode
}

const CharactersPlannerPage = ({ header }: CharactersPlannerPageProps) => (
  <div className="flex h-full flex-col">
    {header}
    <main className="min-h-0 flex-1 overflow-auto p-4 md:p-8">
      <CharactersList />
    </main>
  </div>
)

export default CharactersPlannerPage
