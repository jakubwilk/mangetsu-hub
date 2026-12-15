import { toast } from 'sonner'

// The message doubles as the id, so a repeated one updates its toast instead of stacking a copy.
export const notifyError = (message: string) => toast.error(message, { id: message })

export const notifyInfo = (message: string) => toast.info(message, { id: message })

export const notifyWarning = (message: string) => toast.warning(message, { id: message })
