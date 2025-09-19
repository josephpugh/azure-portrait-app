type Payload = {
  participant: string
  content: string
}

// Mockable REST poster. If VITE_SNIPPETS_ENDPOINT is set, tries to POST there.
// Otherwise logs to console and resolves.
export async function postSnippet(payload: Payload) {
  const url = import.meta.env.VITE_SNIPPETS_ENDPOINT
  if (!url) {
    console.debug('[mock] POST /snippets', payload)
    await new Promise(r => setTimeout(r, 50))
    return { ok: true }
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  return { ok: res.ok }
}