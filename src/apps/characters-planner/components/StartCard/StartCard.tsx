import { Button, Card, CardAction, CardContent, CardHeader, CardTitle } from 'common/components/ui'
import { Pencil } from 'lucide-react'

import type { Character, Violation } from '../../rules'
import { describeMonths } from '../../utils'
import { StartForm } from '../StartForm'
import { StateSummary } from '../StateSummary'
import { ViolationsAlert } from '../ViolationsAlert'

interface StartCardProps {
  character: Character
  warnings: Violation[]
  editing: boolean
  // Another step is being edited.
  locked: boolean
  onEdit: () => void
  onCancel: () => void
  onSave: (character: Character) => void
}

const StartCard = ({
  character,
  warnings,
  editing,
  locked,
  onEdit,
  onCancel,
  onSave,
}: StartCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle>Krok 0: stan startowy</CardTitle>
      {!editing && (
        <CardAction>
          <Button variant="ghost" size="sm" onClick={onEdit} disabled={locked}>
            <Pencil />
            Edytuj
          </Button>
        </CardAction>
      )}
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      {editing ? (
        <StartForm character={character} onSave={onSave} onCancel={onCancel} />
      ) : (
        <>
          <StateSummary state={character.start} />
          <p className="text-sm">
            Posiadane PD: {character.pd}, ciąg aktywności {describeMonths(character.streak)}.
          </p>
          <ViolationsAlert
            title="Stan startowy odbiega od zasad forum"
            messages={warnings.map(({ message }) => message)}
            variant="warning"
          />
        </>
      )}
    </CardContent>
  </Card>
)

export default StartCard
