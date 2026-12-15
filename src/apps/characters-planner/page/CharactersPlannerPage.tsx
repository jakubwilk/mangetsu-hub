import type { ReactNode } from 'react'

interface CharactersPlannerPageProps {
  // The hub header composes other modules, so src/app renders it.
  header: ReactNode
}

const CharactersPlannerPage = ({ header }: CharactersPlannerPageProps) => (
  <div className="flex h-full flex-col">
    {header}
    <main className="min-h-0 flex-1" />
  </div>
)

export default CharactersPlannerPage
