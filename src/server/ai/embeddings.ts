import OpenAI from 'openai'

import { requireModel } from './model'

const client = new OpenAI({
  apiKey: process.env.LLM_AI_EMBEDDING_API_KEY,
  baseURL: process.env.LLM_AI_EMBEDDING_ENDPOINT,
})

export const embedText = async (text: string): Promise<number[]> => {
  const response = await client.embeddings.create({
    model: requireModel('LLM_AI_EMBEDDING_MODEL'),
    input: text,
    // The SDK defaults to base64 and garbles the vector when a provider answers with floats anyway.
    encoding_format: 'float',
  })
  return response.data[0]!.embedding
}
