// Features owned by the platform rather than by one app's own code.

// Served by the RAG chat engine (`server/chat`) — every app with a RAG chat spreads these.
export const RAG_CHAT_FEATURES = [
  { id: 'chat', label: 'Czat' },
  { id: 'sessions', label: 'Historia rozmów' },
  { id: 'rate-limit', label: 'Dzienny limit' },
] as const

export const HUB_FEATURES = [
  { id: 'admin', label: 'Administracja' },
  { id: 'rag-internal', label: 'Wewnętrzne API bazy wiedzy' },
] as const

export type RagChatFeatureId = (typeof RAG_CHAT_FEATURES)[number]['id']
