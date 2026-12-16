import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from 'common/components/ui'
import type { ReactNode } from 'react'

interface PlanFormModalProps {
  title: string
  description?: string
  // Why the form can't be saved yet.
  hint?: ReactNode
  saveLabel: string
  canSave: boolean
  onSave: () => void
  onClose: () => void
  children: ReactNode
}

const PlanFormModal = ({
  title,
  description,
  hint,
  saveLabel,
  canSave,
  onSave,
  onClose,
  children,
}: PlanFormModalProps) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent
      // Fixed height: the window must not resize as costs and warnings come and go.
      className="h-[min(48rem,calc(100dvh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-4xl"
      // A stray click outside must not throw the draft away.
      onInteractOutside={(event) => event.preventDefault()}
      // Radix warns about a missing description unless it is opted out of.
      {...(!description && { 'aria-describedby': undefined })}
    >
      <DialogHeader className="pr-8">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>

      <div className="-mx-4 flex flex-col gap-6 overflow-y-auto px-4 pb-1">{children}</div>

      <DialogFooter className="sm:items-center">
        <p className="text-muted-foreground text-sm empty:hidden sm:mr-auto">{hint}</p>
        <Button variant="ghost" onClick={onClose}>
          Anuluj
        </Button>
        <Button onClick={onSave} disabled={!canSave}>
          {saveLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)

export default PlanFormModal
