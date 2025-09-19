import React, { useEffect, useRef } from 'react'

type Props = { active: boolean }

// Lightweight oscilloscope visual. Tries to use live mic audio;
// falls back to an animated placeholder if mic is unavailable.
export default function MicWaveform({ active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)
  const audioRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fallbackPhase = useRef(0)

  async function start() {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.floor(canvas.clientWidth * dpr)
    canvas.height = Math.floor(canvas.clientHeight * dpr)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const ac = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioRef.current = ac
      const analyser = ac.createAnalyser()
      analyser.fftSize = 1024
      analyserRef.current = analyser

      const src = ac.createMediaStreamSource(stream)
      sourceRef.current = src
      src.connect(analyser)

      const data = new Uint8Array(analyser.frequencyBinCount)

      const draw = () => {
        if (!canvas) return
        const w = canvas.width
        const h = canvas.height

        analyser.getByteTimeDomainData(data)
        ctx.clearRect(0, 0, w, h)
        ctx.lineWidth = Math.max(1, Math.floor(w / 380))
        ctx.beginPath()
        for (let i = 0; i < data.length; i++) {
          const x = (i / data.length) * w
          const v = data[i] / 128.0
          const y = (v * 0.4 + 0.3) * h
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = 'rgba(125, 192, 255, 0.9)'
        ctx.stroke()

        rafRef.current = requestAnimationFrame(draw)
      }
      draw()
    } catch (e) {
      // Fallback: just animate a sine-ish wave
      const drawFallback = () => {
        if (!canvas) return
        const w = canvas.width
        const h = canvas.height
        const ctx2 = canvas.getContext('2d')!
        ctx2.clearRect(0, 0, w, h)
        ctx2.beginPath()
        const phase = (fallbackPhase.current += 0.07)
        const amp = h * 0.15
        for (let x = 0; x < w; x++) {
          const y = h / 2 + Math.sin(x * 0.02 + phase) * amp * (1 + Math.sin(phase * 0.5) * 0.3)
          if (x === 0) ctx2.moveTo(x, y)
          else ctx2.lineTo(x, y)
        }
        ctx2.strokeStyle = 'rgba(125, 192, 255, 0.9)'
        ctx2.lineWidth = Math.max(1, Math.floor(w / 380))
        ctx2.stroke()
        rafRef.current = requestAnimationFrame(drawFallback)
      }
      drawFallback()
    }
  }

  function stop() {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    analyserRef.current?.disconnect()
    sourceRef.current?.disconnect()
    audioRef.current?.close()
    streamRef.current?.getTracks().forEach(t => t.stop())
    analyserRef.current = null
    sourceRef.current = null
    audioRef.current = null
    streamRef.current = null
  }

  useEffect(() => {
    if (active) start()
    else stop()
    return () => stop()
  }, [active])

  return <canvas className="wave" ref={canvasRef} />
}