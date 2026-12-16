import type { ReactNode } from 'react'

import { CharacterPlanner } from '../components'

interface CharacterPageProps {
  header: ReactNode
  characterId: string
}

const CharacterPage = ({ header, characterId }: CharacterPageProps) => (
  <div className="flex h-full flex-col">
    {header}
    <main className="min-h-0 flex-1 overflow-auto p-4 md:p-8">
      <CharacterPlanner id={characterId} />
    </main>
  </div>
)

export default CharacterPage
