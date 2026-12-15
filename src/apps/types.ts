import type { LucideIcon } from 'lucide-react'

export interface RagCategory {
  id: string
  label: string
}

// A node of the hub tree (`app › feature › step`) — every Route Handler belongs to one.
export interface AppFeature {
  id: string
  label: string
}

// Client- and proxy-safe app metadata — no server code, no components.
export interface AppManifest {
  id: string
  path: string
  name: string
  description: string
  icon: LucideIcon
  // Tile background image; without it the tile falls back to the plain card colour.
  background?: string
  roles: readonly { id: string; label: string }[]
  enabled: boolean
  features: readonly AppFeature[]
  // Apps with a RAG knowledge base: document categories, in display order.
  rag?: { categories: readonly RagCategory[] }
}
