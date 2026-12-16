import { UserPen } from 'lucide-react'

import type { AppManifest } from '../types'

export const charactersPlannerManifest = {
  id: 'characters-planner',
  path: '/characters-planner',
  name: 'Planer postaci',
  description: 'Zaplanuj rozwój swojej postaci na forum.',
  icon: UserPen,
  background: '/apps/characters-planner/bg.jpg',
  roles: [{ id: 'USER', label: 'Użytkownik' }],
  enabled: true,
  features: [],
} as const satisfies AppManifest
