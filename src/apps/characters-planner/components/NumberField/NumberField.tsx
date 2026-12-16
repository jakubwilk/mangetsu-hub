'use client'

import { Input } from 'common/components/ui'
import { useId, useState } from 'react'

interface NumberFieldProps {
  label: string
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
}

const NumberField = ({ label, value, min = 0, max, onChange }: NumberFieldProps) => {
  const id = useId()

  // Kept apart from `value`, so the field may be empty or below `min` while typing.
  const [text, setText] = useState(String(value))

  const handleChange = (input: string) => {
    const digits = input.replace(/\D/g, '')
    setText(digits)
    onChange(Math.min(max, Math.max(min, Number(digits))))
  }

  return (
    <div className="flex flex-col justify-end gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        inputMode="numeric"
        maxLength={String(max).length}
        value={text}
        onChange={(e) => handleChange(e.currentTarget.value)}
        onBlur={() => setText(String(value))}
      />
    </div>
  )
}

export default NumberField
