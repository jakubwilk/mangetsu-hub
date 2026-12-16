'use client'

import { Button } from 'common/components/ui'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

import { charactersPlannerManifest } from '../../manifest'
import { useCharacters } from '../../store'
import { describePlan } from '../../utils'
import { PlanTimeline } from '../PlanTimeline'

interface CharacterPlannerProps {
  id: string
}

const CharacterPlanner = ({ id }: CharacterPlannerProps) => {
  const { loaded, characters } = useCharacters()

  const character = characters.find((c) => c.id === id)

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={charactersPlannerManifest.path}>
          <ArrowLeft />
          Wszystkie postacie
        </Link>
      </Button>

      {character && (
        <>
          <div>
            <h1 className="text-xl font-bold break-words text-white">{character.name}</h1>
            <p className="text-muted-foreground text-sm">Cały plan: {describePlan(character)}.</p>
          </div>
          <PlanTimeline key={id} character={character} />
        </>
      )}

      {loaded && !character && (
        <p className="text-muted-foreground text-sm">Nie ma takiej postaci w tej przeglądarce.</p>
      )}
    </div>
  )
}

export default CharacterPlanner
