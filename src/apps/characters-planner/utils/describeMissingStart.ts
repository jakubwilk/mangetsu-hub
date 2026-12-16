import type { CharacterState } from '../rules'

// The forum gives every character a style (t=37) and a profession (t=39) at the start; null when both are there.
export const describeMissingStart = ({ styles, professions }: CharacterState): string | null => {
  const missing = [
    Object.keys(styles).length === 0 && 'styl walki',
    Object.keys(professions).length === 0 && 'profesję',
  ].filter(Boolean)

  return missing.length > 0 ? `Wybierz ${missing.join(' i ')}.` : null
}
