const rules = new Intl.PluralRules('pl')

type Forms = readonly [one: string, few: string, many: string]

// Polish count with its noun, e.g. "1 trening", "2 treningi", "5 treningów".
export const plural = (count: number, [one, few, many]: Forms): string => {
  const category = rules.select(count)
  return `${count} ${category === 'one' ? one : category === 'few' ? few : many}`
}
