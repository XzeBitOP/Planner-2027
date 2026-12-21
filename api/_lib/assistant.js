const OPENROUTER = 'https://openrouter.ai/api/v1'
export const DEFAULT_ANSWER_MODEL = 'google/gemma-4-31b-it:free'
export const PAID_ANSWER_MODEL = 'google/gemma-4-31b-it'
export const DEFAULT_TRANSCRIBE_MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'
export const VOXTRAL_MODEL = 'mistralai/voxtral-small-24b-2507'
const WINDOW_MS = 10 * 60 * 1000
const MAX_REQUESTS = 30
const MAX_AUDIO_BYTES = 3_200_000

export function cleanModel(value, fallback) {
  if (typeof value !== 'string') return fallback
  const model = value.trim()
  if (!/^[a-zA-Z0-9_./:-]{3,120}$/.test(model)) return fallback
  if (model.startsWith('fish-audio/')) return fallback
  return model
}

export function decodeWav(base64) {
  if (typeof base64 !== 'string' || base64.length < 16 || base64.length > 4_400_000) return null
  let bytes
  try {
    bytes = Buffer.from(base64, 'base64')
  } catch {
    return null
  }
  if (bytes.length < 44 || bytes.length > MAX_AUDIO_BYTES) return null
  if (bytes.subarray(0, 4).toString('ascii') !== 'RIFF' || bytes.subarray(8, 12).toString('ascii') !== 'WAVE') return null
  return bytes
}

export function stripReasoning(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, ' ')
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, ' ')
    .replace(/^\s*(transcript|transcription)\s*:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function contentText(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join(' ')
  return ''
}

export function transcriptFrom(payload) {
  if (typeof payload === 'string') return stripReasoning(payload)
  if (!payload || typeof payload !== 'object') return ''
  const message = payload.choices?.[0]?.message
  const fromMessage = stripReasoning(contentText(message?.content))
  if (fromMessage) return fromMessage
  if (typeof payload.text === 'string' && payload.text.trim()) return stripReasoning(payload.text)
  if (typeof payload.transcript === 'string' && payload.transcript.trim()) return stripReasoning(payload.transcript)
  return ''
}

export function answerFrom(payload) {
  return stripReasoning(contentText(payload?.choices?.[0]?.message?.content))
}

export function isCreditError(status, payload) {
  if (status === 402) return true
  const text = `${payload?.error?.message || payload?.error || payload?.message || ''}`.toLowerCase()
  return status >= 400 && /credit|insufficient|balance|payment required|quota exceeded|key limit|daily limit/.test(text)
}

export function friendlyProviderError(status, payload, kind) {
  if (kind === 'transcribe' && (status === 402 || isCreditError(status, payload))) {
    return 'Voice upload needs at least $0.50 OpenRouter credit on your key. Use on-device listening or keyboard dictation in Settings.'
  }
  if (status === 402 || status === 403 || isCreditError(status, payload)) {
    return 'The OpenRouter key limit blocked this answer. Raise the key limit or add credit.'
  }
  if (status === 401) return 'The OpenRouter key was rejected. Check OPENROUTER_API_KEY.'
  if (status === 429) return 'The assistant is busy. Try again in a minute.'
  if (kind === 'transcribe') return 'Could not transcribe that recording. Try on-device listening in Settings.'
  return 'The assistant could not answer just now. Try again.'
}

export function systemPrompt(style) {
  const length = style === 'full'
    ? 'Answer in a short spoken paragraph, still brief enough to hear while driving.'
    : 'Keep the answer to one to three short spoken sentences.'
  return [
    'You are a helpful assistant for Dr. Kenil Shah, an ICU and critical care physician in India.',
    'He may be driving, so answers must be concise and speakable.',
    'Use plain sentences. Do not use markdown, tables, bullet lists, or headings.',
    length,
    'Medical questions can be answered at a clinician level.',
    'If a question is unclear, ask one short clarifying question.',
  ].join(' ')
}

export function takeRate(rate, now = Date.now()) {
  const windowStart = Number(rate?.windowStart) || 0
  const count = Number(rate?.count) || 0
  if (!windowStart || now - windowStart >= WINDOW_MS) {
    return { ok: true, next: { windowStart: now, count: 1 }, retryAfterMs: 0 }
  }
  if (count >= MAX_REQUESTS) {
    return { ok: false, next: { windowStart, count }, retryAfterMs: WINDOW_MS - (now - windowStart) }
  }
  return { ok: true, next: { windowStart, count: count + 1 }, retryAfterMs: 0 }
}

function headers(key) {
  return {
    Authorization: `Bearer ${key}`,
    'HTTP-Referer': 'https://planner-2027-app-pi.vercel.app',
    'X-Title': 'Planner 2027',
  }
}

async function readProvider(response) {
  const text = await response.text()
  try {
    return { status: response.status, payload: text ? JSON.parse(text) : null }
  } catch {
    return { status: response.status, payload: { error: text.slice(0, 240) } }
  }
}

function retryable(status) {
  return status === 429 || status >= 500
}

export async function transcribeWav(key, wav, model) {
  const response = await fetch(`${OPENROUTER}/chat/completions`, {
    method: 'POST',
    headers: { ...headers(key), 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0,
      reasoning: { enabled: false },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Transcribe this audio verbatim. Ignore road noise. Return only the transcript, with no preface and no reasoning.',
            },
            { type: 'input_audio', input_audio: { data: wav.toString('base64'), format: 'wav' } },
          ],
        },
      ],
    }),
  })
  const result = await readProvider(response)
  return { ...result, text: transcriptFrom(result.payload) }
}

async function complete(key, model, messages, style) {
  const response = await fetch(`${OPENROUTER}/chat/completions`, {
    method: 'POST',
    headers: { ...headers(key), 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: style === 'full' ? 420 : 180,
      messages,
    }),
  })
  const result = await readProvider(response)
  return { ...result, text: answerFrom(result.payload) }
}

async function completeWithRetry(key, model, messages, style) {
  const first = await complete(key, model, messages, style)
  if (first.status < 400 && first.text) return first
  if (!retryable(first.status)) return first
  return complete(key, model, messages, style)
}

export async function answerQuestion(key, model, question, history, style) {
  const messages = [
    { role: 'system', content: systemPrompt(style) },
    ...history.flatMap((turn) => [
      { role: 'user', content: turn.question },
      { role: 'assistant', content: turn.answer },
    ]),
    { role: 'user', content: question },
  ]
  const primary = model || DEFAULT_ANSWER_MODEL
  const first = await completeWithRetry(key, primary, messages, style)
  if (first.status < 400 && first.text) return { ...first, model: primary }
  if (primary !== PAID_ANSWER_MODEL) {
    const paid = await completeWithRetry(key, PAID_ANSWER_MODEL, messages, style)
    if (paid.status < 400 && paid.text) return { ...paid, model: PAID_ANSWER_MODEL, fellBack: true }
    return { ...paid, model: PAID_ANSWER_MODEL, previousStatus: first.status }
  }
  return { ...first, model: primary }
}
