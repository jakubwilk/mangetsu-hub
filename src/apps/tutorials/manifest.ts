import { BookOpen } from 'lucide-react'

import { RAG_CHAT_FEATURES } from '../features'
import type { AppManifest } from '../types'

export const tutorialsManifest = {
  id: 'tutorials',
  path: '/tutorials',
  name: 'Poradniki',
  description: 'Asystent AI odpowiadający na pytania o zasady, mechaniki i realia forum.',
  icon: BookOpen,
  background: '/apps/tutorials/bg.png',
  roles: [
    { id: 'USER', label: 'Użytkownik' },
    { id: 'EDITOR', label: 'Redaktor' },
  ],
  enabled: true,
  features: [
    ...RAG_CHAT_FEATURES,
    { id: 'sources', label: 'Zgłaszanie źródeł' },
    { id: 'documents', label: 'Zarządzanie dokumentami' },
  ],
  rag: {
    categories: [
      { id: 'realia', label: 'Realia' },
      { id: 'kompendium', label: 'Kompendium' },
      { id: 'mechanika', label: 'Mechanika' },
      { id: 'inne', label: 'Inne' },
    ],
  },
} as const satisfies AppManifest
