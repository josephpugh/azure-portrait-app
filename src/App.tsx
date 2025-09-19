import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useConversationTranscriber } from './hooks/useConversationTranscriber'
import { useWebSocket } from './hooks/useWebSocket'
import { postSnippet } from './lib/postSnippet'
import MicWaveform from './components/MicWaveform'
import type { InboundEvent } from './types'

export default function App() {
  const [isRecording, setIsRecording] = useState(false)
  const [lines, setLines] = useState<InboundEvent[]>([])
  const outputRef = useRef<HTMLDivElement>(null)

  const ws = useWebSocket(import.meta.env.VITE_WS_URL || 'ws://localhost:8080')

  const transcriber = useConversationTranscriber({
    onRecognized: async ({ text, speakerId }) => {
      // Post snippets to REST endpoint (mocked)
      await postSnippet({
        participant: speakerId || 'unknown',
        content: text
      })
      // If you also want to display the locally recognized text
      // in the output, uncomment the next block.
      /*
      setLines(l => [...l, {
        eventType: 'text',
        participant: speakerId || 'local',
        content: text
      }])
      */
    },
    onError: (err) => {
      console.error(err)
      alert('Speech error: ' + (err?.message || String(err)))
    }
  })

  // Auto-scroll output to bottom as new messages arrive
  useEffect(() => {
    const el = outputRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [lines])

  // Push inbound websocket 'text' events to the output
  useEffect(() => {
    if (!ws.event) return
    if (ws.event.eventType === 'text') {
      setLines(l => [...l, ws.event!])
    }
  }, [ws.event])

  // Start/Stop Recording handler
  const toggle = async () => {
    if (!isRecording) {
      setLines([]) // optional: clear on new session
      await transcriber.start()
      ws.start()
      setIsRecording(true)
    } else {
      await transcriber.stop()
      ws.stop()
      setIsRecording(false)
    }
  }

  return (
    <div className="phone-shell">
      <div className="top">
        <div className="header-row">
          <div className="title">Live Output</div>
          <div className="status">
            {isRecording ? <span className="badge">Recording</span> : <span>Idle</span>}
          </div>
        </div>
        <div className="output" ref={outputRef}>
          {lines.length === 0 ? (
            <div className="hint">Your incoming events will appear here.</div>
          ) : lines.map((line, i) => (
            <div key={i} className="line">
              <div className="speaker">{line.participant}</div>
              <div className="content">{line.content}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bottom">
        <div className="mic-viz">
          <MicWaveform active={isRecording} />
        </div>
        <div className="controls">
          <button
            className={'primary ' + (isRecording ? 'stop' : '')}
            onClick={toggle}
          >
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </button>
        </div>
        <div className="hint">
          Uses Azure Speech SDK (ConversationTranscriber) for diarized recognition; shows inbound WebSocket events above.
        </div>
      </div>
    </div>
  )
}