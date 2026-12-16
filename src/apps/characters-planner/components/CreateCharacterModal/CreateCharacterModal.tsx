'use client'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
} from 'common/components/ui'
import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'

import { charactersPlannerManifest } from '../../manifest'
import { charactersStore } from '../../store'
import { MAX_CHARACTER_NAME_LENGTH } from '../../utils'

const CreateCharacterModal = () => {
  const router = useRouter()

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  // The modal stays open until the new page loads; a second click must not create another character.
  const [created, setCreated] = useState(false)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const id = charactersStore.create(name.trim())
    if (!id) return
    setCreated(true)
    router.push(`${charactersPlannerManifest.path}/${id}`)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Nowa postać
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Nowa postać</DialogTitle>
            <DialogDescription>
              Statystyki i resztę stanu startowego uzupełnisz w następnym widoku.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label htmlFor="character-name" className="text-sm font-medium">
              Nazwa postaci
            </label>
            <Input
              id="character-name"
              maxLength={MAX_CHARACTER_NAME_LENGTH}
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Anuluj
            </Button>
            <Button type="submit" disabled={name.trim() === '' || created}>
              Utwórz
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CreateCharacterModal
