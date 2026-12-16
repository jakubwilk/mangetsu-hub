// Manifests only — never an app's barrel: the proxy imports this registry and must not pull in components.
import { charactersPlannerManifest } from './characters-planner/manifest'
import { HUB_FEATURES } from './features'
import { tutorialsManifest } from './tutorials/manifest'
import type { AppFeature, AppManifest, RagCategory } from './types'

export { HUB_FEATURES, RAG_CHAT_FEATURES, type RagChatFeatureId } from './features'
export type { AppFeature, AppManifest, RagCategory } from './types'

export const APPS = [
  tutorialsManifest,
  charactersPlannerManifest,
] as const satisfies readonly AppManifest[]

export const ROOT_LABEL = 'Administrator'

// Largest markdown accepted as a RAG source — the biggest forum topic today is ~40k characters.
export const MAX_SOURCE_CHARS = 100_000

export const MAX_TITLE_LENGTH = 200

export type App = (typeof APPS)[number]
export type AppId = App['id']
// Apps with a knowledge base — the only ones that can have a RAG chat.
export type RagAppId = Extract<App, { rag: unknown }>['id']
export type AppRole<A extends AppId> = Extract<App, { id: A }>['roles'][number]['id']
export type AppRoles = Partial<Record<AppId, string>>

// The hub tree: the hub itself or an app owns each feature.
export type FeatureOwner = AppId | 'hub'
export type FeatureId<O extends FeatureOwner> = O extends AppId
  ? Extract<App, { id: O }>['features'][number]['id']
  : (typeof HUB_FEATURES)[number]['id']

export const getFeatures = (owner: FeatureOwner): readonly AppFeature[] =>
  owner === 'hub' ? HUB_FEATURES : getApp(owner).features

export const getFeatureLabel = (owner: FeatureOwner, featureId: string): string =>
  getFeatures(owner).find((f) => f.id === featureId)?.label ?? featureId

export interface AppAccess {
  isRoot: boolean
  apps: AppRoles
}

export const isAppId = (id: string): id is AppId => APPS.some((app) => app.id === id)

export const getApp = (id: AppId): App => APPS.find((app) => app.id === id)!

export const getAppByPath = (pathname: string): App | undefined =>
  APPS.find((app) => pathname === app.path || pathname.startsWith(`${app.path}/`))

export const isValidAppRole = (appId: AppId, role: string): boolean =>
  getApp(appId).roles.some((r) => r.id === role)

// A disabled app keeps its roles in the DB but disappears from tiles and admin, and its routes 404.
export const isAppEnabled = (appId: AppId): boolean => getApp(appId).enabled

export const getEnabledApps = (): App[] => APPS.filter((app) => app.enabled)

export const getRagCategories = (appId: AppId): readonly RagCategory[] => {
  const app: AppManifest = getApp(appId)
  return app.rag?.categories ?? []
}

export const isRagCategory = (appId: AppId, category: string): boolean =>
  getRagCategories(appId).some((c) => c.id === category)

export const canAccessApp = (access: AppAccess, appId: AppId): boolean =>
  access.isRoot || access.apps[appId] !== undefined

export const getAccessibleApps = (access: AppAccess): App[] =>
  getEnabledApps().filter((app) => canAccessApp(access, app.id))

// Drops rows for apps or roles no longer in the registry (e.g. a removed app) instead of trusting the DB.
export const toAppRoles = (rows: readonly { app: string; role: string }[]): AppRoles => {
  const roles: AppRoles = {}
  for (const { app, role } of rows) {
    if (isAppId(app) && isValidAppRole(app, role)) roles[app] = role
  }
  return roles
}
