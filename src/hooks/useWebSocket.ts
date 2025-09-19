import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import type { InboundEvent } from '../types'

const EventSchema = z.object({
  eventType: z.literal('text'),
  participant: z.string(),
  content: z.string()
})

export function useWebSocket(url: string) {
  const wsRef = useRef<WebSocket | null>(null)
  const [event, setEvent] = useState<InboundEvent | null>(null)
  const [status, setStatus] = useState<'idle' | 'connecting' | 'open' | 'closed' | 'error'>('idle')

  const start = useCallback(() => {
    try {
      setStatus('connecting')
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => setStatus('open')
      ws.onerror = () => setStatus('error')
      ws.onclose = () => setStatus('closed')

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data)
          const validated = EventSchema.safeParse(parsed)
          if (validated.success) {
            setEvent(validated.data)
          } else {
            console.warn('WS: ignoring unrecognized message', parsed)
          }
        } catch (e) {
          console.warn('WS: failed to parse message', e)
        }
      }
    } catch (e) {
      console.error('WS: failed to connect', e)
      setStatus('error')
    }
  }, [url])

  const stop = useCallback(() => {
    wsRef.current?.close()
    wsRef.current = null
    setStatus('closed')
  }, [])

  useEffect(() => {
    return () => {
      wsRef.current?.close()
    }
  }, [])

  return { start, stop, status, event }
}