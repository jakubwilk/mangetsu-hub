'use client'

import {
  Button,
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from 'common/components/ui'
import { Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { charactersPlannerManifest } from '../../manifest'
import type { Character } from '../../rules'
import { charactersStore, useCharacters } from '../../store'
import { describePlan } from '../../utils'
import { ConfirmDeleteModal } from '../ConfirmDeleteModal'
import { CreateCharacterModal } from '../CreateCharacterModal'

const CharactersList = () => {
  const { loaded, characters } = useCharacters()

  const [deleted, setDeleted] = useState<Character | null>(null)

  const handleDelete = () => {
    if (deleted) charactersStore.remove(deleted.id)
    setDeleted(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Twoje postacie</h1>
          <p className="text-muted-foreground text-sm">
            Zapisują się tylko w tej przeglądarce. Wyczyszczenie jej danych je usunie.
          </p>
        </div>
        <CreateCharacterModal />
      </div>

      {loaded && characters.length === 0 && (
        <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
          Nie masz jeszcze żadnej postaci. Utwórz pierwszą i zaplanuj jej rozwój.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {characters.map((character) => (
          <Card key={character.id} className="hover:ring-primary relative transition-shadow">
            <CardHeader>
              <CardTitle className="min-w-0 break-words text-white">
                {/* The stretched link makes the whole card clickable, except the delete button. */}
                <Link
                  href={`${charactersPlannerManifest.path}/${character.id}`}
                  className="after:absolute after:inset-0"
                >
                  {character.name}
                </Link>
              </CardTitle>
              <CardDescription>{describePlan(character)}</CardDescription>
              <CardAction className="relative">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Usuń postać ${character.name}`}
                  onClick={() => setDeleted(character)}
                >
                  <Trash2 />
                </Button>
              </CardAction>
            </CardHeader>
          </Card>
        ))}
      </div>

      <ConfirmDeleteModal
        open={deleted !== null}
        title="Usuń postać"
        description={`„${deleted?.name ?? ''}” i cały plan rozwoju znikną z tej przeglądarki. Nie da się tego cofnąć.`}
        onClose={() => setDeleted(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}

export default CharactersList
