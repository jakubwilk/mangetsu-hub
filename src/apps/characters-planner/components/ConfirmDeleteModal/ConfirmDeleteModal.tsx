'use client'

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

interface ConfirmDeleteModalProps {
  open: boolean
  title: string
  description: string
  children?: ReactNode
  disabled?: boolean
  onClose: () => void
  onConfirm: () => void
}

const ConfirmDeleteModal = ({
  open,
  title,
  description,
  children,
  disabled,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      {children}
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Anuluj
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={disabled}>
          Usuń
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)

export default ConfirmDeleteModal
