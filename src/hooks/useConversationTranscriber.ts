import { useCallback, useEffect, useRef, useState } from 'react'
import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk'
import { getSpeechAuth } from '../lib/speech'

type RecognizedPayload = { text: string; speakerId?: string }
type Args = {
  onRecognized?: (p: RecognizedPayload) => void
  onError?: (e: Error) => void
}

export function useConversationTranscriber({ onRecognized, onError }: Args) {
  const transcriberRef = useRef<SpeechSDK.ConversationTranscriber | null>(null)
  const [isRunning, setIsRunning] = useState(false)

  const start = useCallback(async () => {
    try {
      if (transcriberRef.current) return

      const auth = await getSpeechAuth()
      const speechConfig = auth.kind === 'token'
        ? SpeechSDK.SpeechConfig.fromAuthorizationToken(auth.token, auth.region)
        : SpeechSDK.SpeechConfig.fromSubscription(auth.key, auth.region)

      // Ensure diarization information is included and detailed output
      try {
        speechConfig.setProperty(SpeechSDK.PropertyId.SpeechServiceResponse_DiarizeIntermediateResults, 'true')
      } catch {}

      speechConfig.setProperty(SpeechSDK.PropertyId.SpeechServiceResponse_RequestWordLevelTimestamps, 'true')
      speechConfig.speechRecognitionLanguage = import.meta.env.VITE_SPEECH_LANGUAGE || 'en-US'

      const audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput()
      const transcriber = new SpeechSDK.ConversationTranscriber(speechConfig, audioConfig)
      transcriberRef.current = transcriber

      // Handle only final results
      transcriber.transcribed = (_s, e) => {
        const res = e.result
        if (res?.reason === SpeechSDK.ResultReason.RecognizedSpeech && res.text) {
          onRecognized?.({ text: res.text, speakerId: (res as any).speakerId })
        }
      }

      transcriber.canceled = (_s, e) => {
        const err = new Error(`Canceled: ${SpeechSDK.CancellationReason[e.reason]} - ${e.errorDetails || ''}`)
        onError?.(err)
      }

      transcriber.sessionStopped = () => {
        setIsRunning(false)
      }

      await new Promise<void>((resolve, reject) => {
        transcriber.startTranscribingAsync(() => resolve(), (err) => reject(err))
      })

      setIsRunning(true)
    } catch (e: any) {
      onError?.(e instanceof Error ? e : new Error(String(e)))
    }
  }, [onRecognized, onError])

  const stop = useCallback(async () => {
    const t = transcriberRef.current
    if (!t) return
    await new Promise<void>((resolve) => {
      t.stopTranscribingAsync(() => resolve(), () => resolve())
    })
    t.close()
    transcriberRef.current = null
    setIsRunning(false)
  }, [])

  useEffect(() => {
    return () => {
      transcriberRef.current?.stopTranscribingAsync(() => {}, () => {})
      transcriberRef.current?.close()
      transcriberRef.current = null
    }
  }, [])

  return { start, stop, isTranscribing: isRunning }
}