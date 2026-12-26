import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { embedText } from './embeddings'

const { createMock } = vi.hoisted(() => ({ createMock: vi.fn() }))

vi.mock('openai', () => ({
  default: class {
    embeddings = { create: createMock }
  },
}))

beforeEach(() => {
  vi.stubEnv('LLM_AI_EMBEDDING_MODEL', 'test-model')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

it('asks for plain floats instead of the SDK’s default base64', async () => {
  createMock.mockResolvedValue({ data: [{ embedding: [0.1, 0.2] }] })

  await expect(embedText('Waluty')).resolves.toEqual([0.1, 0.2])
  expect(createMock).toHaveBeenCalledWith({
    model: 'test-model',
    input: 'Waluty',
    encoding_format: 'float',
  })
})
