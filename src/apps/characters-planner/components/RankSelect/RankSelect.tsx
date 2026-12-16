import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from 'common/components/ui'

// Radix Select doesn't accept an empty item value.
const EMPTY = 'none'

interface RankSelectProps<Rank extends string> {
  label: string
  value: Rank | undefined
  options: readonly { value: Rank; label: string }[]
  // Adds an option that clears the choice.
  emptyLabel?: string
  onChange: (value: Rank | undefined) => void
}

const RankSelect = <Rank extends string>({
  label,
  value,
  options,
  emptyLabel,
  onChange,
}: RankSelectProps<Rank>) => (
  <Select
    value={value ?? EMPTY}
    onValueChange={(next) => onChange(next === EMPTY ? undefined : (next as Rank))}
    disabled={options.length === 0}
  >
    <SelectTrigger aria-label={label} className="w-full min-w-0">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {emptyLabel && <SelectItem value={EMPTY}>{emptyLabel}</SelectItem>}
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
)

export default RankSelect
