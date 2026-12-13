import { tutorialsManifest } from '../manifest'

export const TUTORIALS_APP = tutorialsManifest.id

// The knowledge base is managed by EDITORs (changes wait for ROOT) and ROOT.
export const EDITOR_ACCESS = { roles: ['EDITOR'] } as const
