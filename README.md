# Azure Portrait Transcriber (Vite + React + TS)

A minimal portrait-mode React app (380px content width) that:
- Uses **Azure Speech SDK ConversationTranscriber** (with diarization) to perform real-time transcription when you press **Start Recording**.
- Posts **final** recognized text snippets to a REST endpoint (mocked by default).
- Opens a **WebSocket** on start and displays inbound `{ eventType: 'text', participant, content }` events in the top output panel.
- Shows a microphone **waveform** while recording.

## Quickstart

```bash
npm i
npm run dev
```

Then open the printed local URL in a browser over HTTPS (browsers typically require HTTPS for microphone access).

### Configure auth (choose one)

**Recommended (prod)**: Provide a short-lived token from a backend route that returns `{ token, region }` and set:

```bash
VITE_SPEECH_TOKEN_URL=http://localhost:7071/api/speech/token
VITE_SPEECH_REGION=eastus
```

**Dev-only fallback** (do not ship secrets to clients):

```bash
VITE_SPEECH_KEY=your-speech-subscription-key
VITE_SPEECH_REGION=eastus
```

Optionally set `VITE_SPEECH_LANGUAGE` (defaults to `en-US`).

### WebSocket

Set `VITE_WS_URL` to your server (defaults to `ws://localhost:8080`). On each message like:

```json
{ "eventType": "text", "participant": "speaker 1", "content": "some text" }
```

the app appends a line in the top output panel.

### REST snippet posting

If `VITE_SNIPPETS_ENDPOINT` is set, the app POSTs `{ participant, content }` for each **final** transcription result. If unset, it logs to the console (mock).

### Notes

- The app listens for **final** results via the `transcribed` event and **ignores interim** `transcribing` results by design.
- We set `SpeechServiceResponse_DiarizeIntermediateResults=true` to ensure diarization info is available; `ConversationTranscriber` exposes `result.speakerId` on results.
- The waveform prefers real microphone audio; if unavailable, it animates a placeholder.
- Mobile browsers may ask for microphone permission twice if both the Speech SDK and the waveform attempt access. This app gracefully falls back to a synthetic waveform if needed.

## File Layout

- `src/hooks/useConversationTranscriber.ts` — wraps Azure SDK start/stop & events.
- `src/hooks/useWebSocket.ts` — connects to your WS server and yields events.
- `src/components/MicWaveform.tsx` — mic oscilloscope visualization.
- `src/lib/postSnippet.ts` — mocked REST poster.
- `src/lib/speech.ts` — token/subscription helper.
- `src/App.tsx` — UI layout (top 2/3 output, bottom 1/3 controls).

## Legal / Security

**Never** expose subscription keys in production clients. Use a token endpoint that exchanges your server-side key for a short-lived client token.