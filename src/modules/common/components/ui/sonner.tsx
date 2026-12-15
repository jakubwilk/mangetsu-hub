'use client'

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
        close: <XIcon className="size-4" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      toastOptions={{
        closeButtonAriaLabel: 'Zamknij',
        classNames: {
          toast: 'cn-toast',
          // `!` because sonner's own stylesheet is unlayered and would win over Tailwind utilities.
          closeButton:
            'static! order-last size-6! shrink-0 transform-none! rounded-md! border-0! bg-transparent! opacity-70 transition-opacity! hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2! focus-visible:ring-ring!',
          error:
            '[--normal-bg:color-mix(in_oklab,var(--destructive)_18%,var(--popover))] [--normal-border:color-mix(in_oklab,var(--destructive)_45%,var(--popover))] [--normal-text:color-mix(in_oklab,var(--destructive)_35%,white)]',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
