// Providers may lack a separate thinking budget — `max_tokens` covers thinking and answer together,
// so the request asks for both and the chat stream enforces the thinking share itself.
export const ANSWER_MAX_TOKENS = 8192
export const THINKING_MAX_TOKENS = 8192
export const MAX_COMPLETION_TOKENS = ANSWER_MAX_TOKENS + THINKING_MAX_TOKENS

// The stream carries no per-chunk token counts; at ~3+ chars per token this cuts off thinking
// before it can eat into the answer's share.
export const MAX_THINKING_CHARS = THINKING_MAX_TOKENS * 3
