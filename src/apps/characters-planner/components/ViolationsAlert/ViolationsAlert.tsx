import { Alert, AlertDescription, AlertTitle } from 'common/components/ui'
import { OctagonX, TriangleAlert } from 'lucide-react'

interface ViolationsAlertProps {
  title: string
  messages: string[]
  variant?: 'error' | 'warning'
}

const ViolationsAlert = ({ title, messages, variant = 'error' }: ViolationsAlertProps) => {
  if (messages.length === 0) return null

  const isError = variant === 'error'
  return (
    <Alert variant={isError ? 'destructive' : 'default'}>
      {isError ? <OctagonX /> : <TriangleAlert />}
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <ul className="list-disc pl-4">
          {/* Two techniques may share a name, and so a message. */}
          {[...new Set(messages)].map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}

export default ViolationsAlert
