import { Button, Card, CardAction, CardContent, CardHeader, CardTitle } from 'common/components/ui'
import { Pencil } from 'lucide-react'

import type { Character, Violation } from '../../rules'
import { describeHearts, describeMonths } from '../../utils'
import { StateSummary } from '../StateSummary'
import { ViolationsAlert } from '../ViolationsAlert'

interface StartCardProps {
  character: Character
  warnings: Violation[]
  onEdit: () => void
}

const StartCard = ({ character, warnings, onEdit }: StartCardProps) => (
  <Card>
    <CardHeader>
      <CardTitle>Krok 0: stan startowy</CardTitle>
      <CardAction>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <Pencil />
          Edytuj
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      <StateSummary state={character.start} />
      <div className="flex flex-col gap-1 text-sm">
        <p>
          Posiadane PD: {character.pd}, ciąg aktywności {describeMonths(character.streak)}.
        </p>
        <p>
          Serca Klątw: {describeHearts(character.hearts)}, ukończone wyzwania:{' '}
          {character.challengesDone}.
        </p>
      </div>
      <ViolationsAlert
        title="Stan startowy odbiega od zasad forum"
        messages={warnings.map(({ message }) => message)}
        variant="warning"
      />
    </CardContent>
  </Card>
)

export default StartCard
