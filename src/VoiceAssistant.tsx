import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { usePlanner } from './store'
import { api } from './lib/syncClient'
import { uid } from './lib/ids'
import {
  blobToWavBase64,
  deviceSpeechAvailable,
  openMic,
  pickRecorderType,
  primeSpeech,
  rmsLevel,
  speakAnswer,
  startDeviceSpeech,
  stopSpeech,
} from './lib/voice'
import type { VoiceListenMode, VoiceTurn } from './types'

type Phase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking'

const LABELS: Record<Phase, string> = {
  idle: 'Ask',
  listening: 'Listening',
  transcribing: 'Transcribing',
  thinking: 'Thinking',
  speaking: 'Speaking',
}

function activeListenMode(preferred: VoiceListenMode): VoiceListenMode {
  if (preferred === 'cloud' || preferred === 'keyboard') return preferred
  return deviceSpeechAvailable() ? 'device' : 'keyboard'
}

export function VoiceAssistant() {
  const { state, setState } = usePlanner()
  const [phase, setPhase] = useState<Phase>('idle')
  const [open, setOpen] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [dictating, setDictating] = useState(false)
  const [configured, setConfigured] = useState<boolean | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const chunks = useRef<Blob[]>([])
  const audio = useRef<AudioContext | null>(null)
  const watch = useRef<number | null>(null)
  const speech = useRef<{ stop: () => void; abort: () => void } | null>(null)
  const dictationTimer = useRef<number | null>(null)
  const dictationField = useRef<HTMLTextAreaElement | null>(null)
  const startedAt = useRef(0)
  const heard = useRef(false)
  const silentSince = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  const draftRef = useRef('')
  phaseRef.current = phase
  draftRef.current = draft

  const settings = state.settings
  const history = state.voiceHistory ?? []

  useEffect(() => {
    api<{ configured?: boolean }>('/api/assistant')
      .then((result) => setConfigured(Boolean(result.data.configured)))
      .catch(() => setConfigured(null))
    return () => {
      stopSpeech()
      cleanupMic()
      speech.current?.abort()
      if (dictationTimer.current) window.clearTimeout(dictationTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!dictating) return
    const field = dictationField.current
    field?.focus()
    const again = window.setTimeout(() => field?.focus(), 50)
    return () => window.clearTimeout(again)
  }, [dictating])

  const cleanupMic = () => {
    if (watch.current) window.clearInterval(watch.current)
    watch.current = null
    recorder.current = null
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    audio.current?.close().catch(() => undefined)
    audio.current = null
  }

  const remember = (question: string, reply: string) => {
    const turn: VoiceTurn = { id: uid(), at: Date.now(), question, answer: reply }
    setState((prev) => ({ ...prev, voiceHistory: [...(prev.voiceHistory ?? []), turn].slice(-10) }))
  }

  const finishAnswer = (question: string, reply: string) => {
    setDictating(false)
    setTranscript(question)
    setAnswer(reply)
    setError('')
    remember(question, reply)
    if (settings.voiceSpeak) {
      setPhase('speaking')
      speakAnswer(reply, () => setPhase('idle'))
    } else {
      setPhase('idle')
    }
  }

  const askServer = async (payload: Record<string, unknown>) => {
    setOpen(true)
    setDictating(false)
    setPhase(payload.audio ? 'transcribing' : 'thinking')
    try {
      const result = await api<{ transcript?: string; answer?: string; error?: string; configured?: boolean }>('/api/assistant', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          style: settings.voiceStyle,
          answerModel: settings.voiceAnswerModel,
          transcribeModel: settings.voiceTranscribeModel,
          history: history.slice(-4),
        }),
      })
      if (result.data.configured === false || result.data.error === 'Assistant not set up yet') {
        setConfigured(false)
        setError('Assistant not set up yet')
        setPhase('idle')
        return
      }
      if (!result.ok || !result.data.answer) {
        setTranscript(result.data.transcript || String(payload.text || transcript))
        setError(result.data.error || 'The assistant could not answer just now.')
        setPhase('idle')
        return
      }
      finishAnswer(result.data.transcript || String(payload.text || ''), result.data.answer)
    } catch {
      setError('Could not reach the assistant. Check the connection and try again.')
      setPhase('idle')
    }
  }

  const sendText = (text: string) => {
    const question = text.trim()
    if (!question) return
    if (dictationTimer.current) window.clearTimeout(dictationTimer.current)
    dictationTimer.current = null
    setTranscript(question)
    askServer({ text: question }).catch(() => undefined)
  }

  const openKeyboard = () => {
    setError('')
    setAnswer('')
    setTranscript('')
    setDraft('')
    setDictating(true)
    setOpen(true)
    setPhase('listening')
    primeSpeech()
  }

  const onDraft = (value: string) => {
    setDraft(value)
    setTranscript(value)
    if (dictationTimer.current) window.clearTimeout(dictationTimer.current)
    if (!value.trim()) return
    dictationTimer.current = window.setTimeout(() => {
      if (draftRef.current.trim()) sendText(draftRef.current)
    }, 2500)
  }

  const stopListening = () => {
    if (speech.current) {
      speech.current.stop()
      speech.current = null
      return
    }
    if (dictating) {
      if (draftRef.current.trim()) sendText(draftRef.current)
      return
    }
    const active = recorder.current
    if (!active || active.state === 'inactive') return
    active.stop()
  }

  const startDevice = () => {
    setError('')
    setTranscript('')
    setAnswer('')
    setDictating(false)
    setOpen(true)
    primeSpeech()
    startedAt.current = Date.now()
    const session = startDeviceSpeech({
      onInterim: (text) => setTranscript(text),
      onFinal: (text) => {
        speech.current = null
        if (watch.current) window.clearInterval(watch.current)
        watch.current = null
        if (text.trim()) sendText(text)
        else {
          setError('I could not hear a question. Try again.')
          setPhase('idle')
        }
      },
      onError: () => {
        speech.current = null
        openKeyboard()
      },
    })
    if (!session) {
      openKeyboard()
      return
    }
    speech.current = session
    setPhase('listening')
    watch.current = window.setInterval(() => {
      if (Date.now() - startedAt.current >= 60000) stopListening()
    }, 250)
  }

  const startCloud = async () => {
    setError('')
    setTranscript('')
    setAnswer('')
    setDictating(false)
    setOpen(true)
    primeSpeech()
    try {
      const mic = await openMic()
      stream.current = mic
      const context = new AudioContext()
      audio.current = context
      const source = context.createMediaStreamSource(mic)
      const analyser = context.createAnalyser()
      analyser.fftSize = 2048
      source.connect(analyser)
      const samples = new Uint8Array(new ArrayBuffer(analyser.fftSize))
      const mimeType = pickRecorderType()
      const media = mimeType ? new MediaRecorder(mic, { mimeType }) : new MediaRecorder(mic)
      chunks.current = []
      media.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data)
      }
      media.onstop = () => {
        const blob = new Blob(chunks.current, { type: media.mimeType || 'audio/webm' })
        cleanupMic()
        if (blob.size < 800) {
          setError('I could not hear a question. Try again.')
          setPhase('idle')
          return
        }
        setPhase('transcribing')
        blobToWavBase64(blob)
          .then((audio64) => askServer({ audio: audio64, format: 'wav' }))
          .catch(() => {
            setError('The recording could not be prepared. Try again.')
            setPhase('idle')
          })
      }
      recorder.current = media
      startedAt.current = Date.now()
      heard.current = false
      silentSince.current = Date.now()
      media.start()
      setPhase('listening')
      watch.current = window.setInterval(() => {
        const now = Date.now()
        const level = rmsLevel(analyser, samples)
        if (level > 0.035) {
          heard.current = true
          silentSince.current = now
        }
        const elapsed = now - startedAt.current
        const silentFor = now - silentSince.current
        if (elapsed >= 60000 || (elapsed > 900 && silentFor >= 2000 && (heard.current || elapsed > 4000))) stopListening()
      }, 120)
    } catch {
      cleanupMic()
      setError('Microphone permission is needed to ask by voice.')
      setPhase('idle')
    }
  }

  const startListening = () => {
    const mode = activeListenMode(settings.voiceListenMode)
    if (mode === 'keyboard') openKeyboard()
    else if (mode === 'cloud') startCloud().catch(() => undefined)
    else startDevice()
  }

  const onMic = () => {
    if (phaseRef.current === 'speaking') {
      stopSpeech()
      setPhase('idle')
      return
    }
    if (phaseRef.current === 'listening') {
      stopListening()
      return
    }
    if (phaseRef.current === 'transcribing' || phaseRef.current === 'thinking') return
    if (configured === false) {
      setOpen(true)
      setError('Assistant not set up yet')
      return
    }
    startListening()
  }

  const close = () => {
    if (phase === 'listening') {
      speech.current?.abort()
      speech.current = null
      if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop()
      cleanupMic()
    }
    if (dictationTimer.current) window.clearTimeout(dictationTimer.current)
    stopSpeech()
    setDictating(false)
    setPhase('idle')
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        className={`voice-mic ${phase}`}
        aria-label={phase === 'listening' ? 'Stop listening' : phase === 'speaking' ? 'Stop speaking' : 'Ask the voice assistant'}
        onClick={onMic}
      >
        <span className="voice-ring" aria-hidden="true" />
        {phase === 'listening' ? <Square size={28} fill="currentColor" /> : <Mic size={34} strokeWidth={2.2} />}
        <span className="voice-mic-label">{LABELS[phase]}</span>
      </button>
      {open && (
        <div className="voice-sheet-back">
          <section className="voice-sheet" role="dialog" aria-label="Voice assistant">
            <p className="kicker">{LABELS[phase]}</p>
            <p className="voice-status">
              {phase === 'listening' && dictating && 'Tap the keyboard mic, speak, then pause or press Send.'}
              {phase === 'listening' && !dictating && 'Listening. Tap the mic to stop.'}
              {phase === 'transcribing' && 'Turning speech into text.'}
              {phase === 'thinking' && 'Working out an answer.'}
              {phase === 'speaking' && 'Speaking the answer. Tap the mic to stop.'}
              {phase === 'idle' && (error ? 'Could not finish that question.' : 'Ready for another question.')}
            </p>
            {dictating && (
              <textarea
                ref={dictationField}
                className="voice-dictation"
                value={draft}
                rows={3}
                autoFocus
                inputMode="text"
                enterKeyHint="send"
                placeholder="Speak with the keyboard mic"
                aria-label="Dictated question"
                onChange={(event) => onDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    sendText(draft)
                  }
                }}
              />
            )}
            {transcript && !dictating && (
              <div className="voice-block">
                <p className="voice-label">You asked</p>
                <p className="voice-text">{transcript}</p>
              </div>
            )}
            {answer && (
              <div className="voice-block">
                <p className="voice-label">Answer</p>
                <p className="voice-text answer">{answer}</p>
              </div>
            )}
            {error && <p className="voice-error">{error}</p>}
            {history.length > 0 && !dictating && (
              <div className="voice-history">
                <p className="voice-label">Recent</p>
                {history.slice(-3).reverse().map((turn) => (
                  <p key={turn.id}>{turn.question}</p>
                ))}
              </div>
            )}
            <div className="voice-actions">
              {dictating ? (
                <button type="button" className="solid voice-again" onClick={() => sendText(draft)} disabled={!draft.trim()}>Send</button>
              ) : phase === 'listening' ? (
                <button type="button" className="solid voice-again" onClick={stopListening}>Stop</button>
              ) : (
                <button type="button" className="solid voice-again" onClick={() => { stopSpeech(); startListening() }} disabled={phase === 'transcribing' || phase === 'thinking'}>
                  Ask again
                </button>
              )}
              <button type="button" className="ghost voice-close" onClick={close}>Close</button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
