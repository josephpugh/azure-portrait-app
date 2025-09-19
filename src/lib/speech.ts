// Helpers for acquiring a Speech auth token or using a subscription for local testing.
// Never ship a subscription key in a production client! Use a token endpoint instead.
type Auth =
  | { kind: 'token'; token: string; region: string }
  | { kind: 'subscription'; key: string; region: string }

export async function getSpeechAuth(): Promise<Auth> {
  const tokenUrl = import.meta.env.VITE_SPEECH_TOKEN_URL
  const regionFromEnv = import.meta.env.VITE_SPEECH_REGION
  const key = import.meta.env.VITE_SPEECH_KEY

  if (tokenUrl) {
    const r = await fetch(tokenUrl)
    if (!r.ok) throw new Error('Failed to fetch speech token')
    const data = await r.json()
    // Expect shape { token: string, region: string }
    return { kind: 'token', token: data.token, region: data.region || regionFromEnv }
  }
  if (!key || !regionFromEnv) {
    throw new Error('Set VITE_SPEECH_TOKEN_URL or VITE_SPEECH_KEY + VITE_SPEECH_REGION in your .env')
  }
  return { kind: 'subscription', key, region: regionFromEnv }
}