/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SPEECH_TOKEN_URL?: string
  readonly VITE_SPEECH_KEY?: string
  readonly VITE_SPEECH_REGION?: string
  readonly VITE_SPEECH_LANGUAGE?: string
  readonly VITE_WS_URL?: string
  readonly VITE_SNIPPETS_ENDPOINT?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}