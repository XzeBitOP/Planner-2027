import { requireProfile } from './_lib/auth.js'
import {
  DEFAULT_ANSWER_MODEL,
  DEFAULT_TRANSCRIBE_MODEL,
  answerQuestion,
  cleanModel,
  decodeWav,
  friendlyProviderError,
  takeRate,
  transcribeWav,
} from './_lib/assistant.js'
import { json, readBody } from './_lib/http.js'
import { readJson, writeJson } from './_lib/store.js'

export const maxDuration = 60

function mockEnabled() {
  return !process.env.VERCEL && process.env.ASSISTANT_MOCK === '1'
}

function assistantReady() {
  return Boolean(process.env.OPENROUTER_API_KEY) || mockEnabled()
}

function historyFrom(value) {
  if (!Array.isArray(value)) return []
  return value
    .filter((turn) => turn && typeof turn.question === 'string' && typeof turn.answer === 'string')
    .slice(-4)
    .map((turn) => ({
      question: turn.question.slice(0, 400),
      answer: turn.answer.slice(0, 600),
    }))
}

export async function GET(request) {
  const profile = await requireProfile(request)
  if (!profile) return json({ error: 'Sign in first' }, 401)
  return json({ configured: assistantReady() })
}

export async function POST(request) {
  const profile = await requireProfile(request)
  if (!profile) return json({ error: 'Sign in first' }, 401)

  const key = process.env.OPENROUTER_API_KEY
  if (!assistantReady()) return json({ error: 'Assistant not set up yet', configured: false }, 503)

  const ratePath = `p/${profile.id}/assistant`
  const rate = takeRate(await readJson(ratePath))
  if (!rate.ok) {
    return json({ error: 'Too many questions. Wait a few minutes and try again.', retryAfterMs: rate.retryAfterMs }, 429)
  }
  await writeJson(ratePath, rate.next)

  const body = await readBody(request)
  const style = body?.style === 'full' ? 'full' : 'short'
  const answerModel = cleanModel(body?.answerModel, DEFAULT_ANSWER_MODEL)
  const transcribeModel = cleanModel(body?.transcribeModel, DEFAULT_TRANSCRIBE_MODEL)
  const history = historyFrom(body?.history)
  let transcript = typeof body?.text === 'string' ? body.text.trim().slice(0, 500) : ''

  if (mockEnabled()) {
    const spoken = transcript || 'What should I watch for on tonight\'s shift?'
    return json({
      transcript: spoken,
      answer: 'Watch blood pressure, urine output, and lactate. Call early if any of them worsen.',
      model: 'mock',
    })
  }

  try {
    if (!transcript) {
      const wav = decodeWav(body?.audio)
      if (!wav) return json({ error: 'The recording could not be read. Try again.' }, 400)
      const heard = await transcribeWav(key, wav, transcribeModel)
      if (heard.status >= 400) {
        const credit = heard.status === 402
        return json({ error: friendlyProviderError(heard.status, heard.payload, 'transcribe') }, credit ? 402 : 502)
      }
      transcript = heard.text
      if (!transcript) return json({ error: 'I could not hear a question. Try again.' }, 422)
    }

    const answered = await answerQuestion(key, answerModel, transcript, history, style)
    if (answered.status >= 400 || !answered.text) {
      return json({
        error: friendlyProviderError(answered.status, answered.payload, 'answer'),
        transcript,
      }, answered.status === 402 ? 402 : 502)
    }
    return json({ transcript, answer: answered.text, model: answered.model })
  } catch {
    return json({ error: 'Could not reach the assistant. Check the connection and try again.' }, 502)
  }
}
