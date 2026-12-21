const TARGET_RATE = 16000

export function pickRecorderType() {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
  return types.find((type) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) || ''
}

export async function openMic() {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  })
}

function encodeWav(samples: Float32Array, sampleRate: number) {
  const bytes = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(bytes)
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }
  write(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  let offset = 44
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i] ?? 0))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
    offset += 2
  }
  return new Blob([bytes], { type: 'audio/wav' })
}

export async function blobToWavBase64(blob: Blob) {
  const context = new AudioContext()
  const decoded = await context.decodeAudioData(await blob.arrayBuffer())
  await context.close()
  const frames = Math.max(1, Math.ceil(decoded.duration * TARGET_RATE))
  const offline = new OfflineAudioContext(1, frames, TARGET_RATE)
  const mono = offline.createBuffer(1, decoded.length, decoded.sampleRate)
  const channel = mono.getChannelData(0)
  for (let i = 0; i < decoded.length; i += 1) {
    let sum = 0
    for (let c = 0; c < decoded.numberOfChannels; c += 1) sum += decoded.getChannelData(c)[i] ?? 0
    channel[i] = sum / decoded.numberOfChannels
  }
  const source = offline.createBufferSource()
  source.buffer = mono
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  const wav = encodeWav(rendered.getChannelData(0), TARGET_RATE)
  const buffer = await wav.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function rmsLevel(analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>) {
  analyser.getByteTimeDomainData(buffer)
  let sum = 0
  for (let i = 0; i < buffer.length; i += 1) {
    const value = ((buffer[i] ?? 128) - 128) / 128
    sum += value * value
  }
  return Math.sqrt(sum / buffer.length)
}

type FullyApi = {
  textToSpeech?: (text: string, locale?: string) => void
  stopTextToSpeech?: () => void
  startSpeechRecognition?: (locale?: string) => void
  stopSpeechRecognition?: () => void
  bind?: (event: string, code: string) => void
}

function fullyApi(): FullyApi | null {
  const fully = (window as Window & { fully?: FullyApi }).fully
  return fully && typeof fully === 'object' ? fully : null
}

export function fullySpeechRecognitionAvailable() {
  const fully = fullyApi()
  return Boolean(fully && typeof fully.startSpeechRecognition === 'function')
}

export function browserSpeechRecognitionAvailable() {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognition
    webkitSpeechRecognition?: new () => SpeechRecognition
  }
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition)
}

export function deviceSpeechAvailable() {
  return browserSpeechRecognitionAvailable() || fullySpeechRecognitionAvailable()
}

type SpeechRecognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

export function startDeviceSpeech(handlers: {
  onInterim: (text: string) => void
  onFinal: (text: string) => void
  onError: (message: string) => void
}) {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognition
    webkitSpeechRecognition?: new () => SpeechRecognition
  }
  const Ctor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
  if (Ctor) {
    const recognition = new Ctor()
    recognition.lang = 'en-IN'
    recognition.interimResults = true
    recognition.continuous = true
    let finalText = ''
    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript || ''
        if (event.results[i]?.isFinal) finalText = `${finalText} ${piece}`.trim()
        else interim = `${interim} ${piece}`.trim()
      }
      handlers.onInterim(`${finalText} ${interim}`.trim())
    }
    recognition.onerror = (event) => {
      if (event.error === 'aborted' || event.error === 'no-speech') return
      handlers.onError('On-device listening failed. Trying voice upload.')
    }
    recognition.onend = () => handlers.onFinal(finalText.trim())
    recognition.start()
    return {
      stop: () => recognition.stop(),
      abort: () => recognition.abort(),
    }
  }

  const fully = fullyApi()
  if (fully?.startSpeechRecognition) {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<{ text?: string; final?: boolean }>).detail
      const text = detail?.text || ''
      if (!text) return
      handlers.onInterim(text)
      if (detail?.final) handlers.onFinal(text)
    }
    window.addEventListener('fullySpeechResult', listener)
    fully.bind?.('speechRecognitionResult', 'window.dispatchEvent(new CustomEvent("fullySpeechResult",{detail:{text:"$text",final:"$final"==="true"}}))')
    fully.startSpeechRecognition('en-IN')
    return {
      stop: () => {
        fully.stopSpeechRecognition?.()
        window.removeEventListener('fullySpeechResult', listener)
      },
      abort: () => {
        fully.stopSpeechRecognition?.()
        window.removeEventListener('fullySpeechResult', listener)
      },
    }
  }

  handlers.onError('On-device listening is not available.')
  return null
}

export function stopSpeech() {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  fullyApi()?.stopTextToSpeech?.()
}

export function primeSpeech() {
  if (typeof speechSynthesis === 'undefined') return
  const warm = new SpeechSynthesisUtterance(' ')
  warm.volume = 0
  speechSynthesis.speak(warm)
}

function pickVoice() {
  const voices = speechSynthesis.getVoices()
  return (
    voices.find((voice) => voice.lang.toLowerCase() === 'en-in') ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith('en-in')) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith('en')) ||
    null
  )
}

export function speakAnswer(text: string, onEnd: () => void) {
  const fully = fullyApi()
  const synthMissing = typeof speechSynthesis === 'undefined' || speechSynthesis.getVoices().length === 0
  if (fully?.textToSpeech && synthMissing && text.trim()) {
    fully.textToSpeech(text, 'en_IN')
    window.setTimeout(onEnd, Math.min(20000, 900 + text.length * 55))
    return
  }
  if (typeof speechSynthesis === 'undefined' || !text.trim()) {
    onEnd()
    return
  }
  stopSpeech()
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = pickVoice()
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang || 'en-IN'
  utterance.rate = 1
  utterance.onend = onEnd
  utterance.onerror = onEnd
  speechSynthesis.speak(utterance)
}
