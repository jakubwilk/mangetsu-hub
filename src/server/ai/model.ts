// A missing model is a deployment mistake, not a transient outage — fail-open paths
// (guardrail, embeddings) rethrow it so it reaches the user instead of being swallowed.
export class ModelConfigError extends Error {
  constructor(envName: string) {
    super(`Brak konfiguracji modelu językowego: zmienna ${envName} nie jest ustawiona.`)
    this.name = 'ModelConfigError'
  }
}

export const requireModel = (envName: string): string => {
  const model = process.env[envName]
  if (!model) throw new ModelConfigError(envName)
  return model
}

const REASONING_EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const

type ReasoningEffortValue = (typeof REASONING_EFFORTS)[number]

const isReasoningEffort = (value: string): value is ReasoningEffortValue =>
  (REASONING_EFFORTS as readonly string[]).includes(value)

// Unset means the model's default; a typo must fail loudly, not turn every request into a 400.
export const readReasoningEffort = (envName: string): ReasoningEffortValue | undefined => {
  const value = process.env[envName]
  if (!value) return undefined
  if (!isReasoningEffort(value)) {
    throw new Error(
      `Nieprawidłowa wartość ${envName}: "${value}". Dozwolone: ${REASONING_EFFORTS.join(', ')}.`,
    )
  }
  return value
}
