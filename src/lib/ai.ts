import { getSettings } from './db'

export class AIError extends Error {}

async function callAnthropic(system: string, user: string, apiKey: string, model: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 2048,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new AIError(`Anthropic request failed (${res.status}): ${body}`)
  }

  const data = await res.json()
  const text = data?.content?.[0]?.text
  if (typeof text !== 'string') {
    throw new AIError('Anthropic response missing text content')
  }
  return text
}

async function callOpenAI(system: string, user: string, apiKey: string, model: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new AIError(`OpenAI request failed (${res.status}): ${body}`)
  }

  const data = await res.json()
  const text = data?.choices?.[0]?.message?.content
  if (typeof text !== 'string') {
    throw new AIError('OpenAI response missing message content')
  }
  return text
}

/** Provider-agnostic entrypoint. Every feature calls this and never touches provider specifics. */
export async function generate(system: string, user: string): Promise<string> {
  const settings = await getSettings()

  if (!settings.apiKey) {
    throw new AIError('No API key configured. Add one in Settings.')
  }

  if (settings.provider === 'anthropic') {
    return callAnthropic(system, user, settings.apiKey, settings.model)
  }
  return callOpenAI(system, user, settings.apiKey, settings.model)
}

/** Models occasionally wrap JSON in ```json fences despite instructions — unwrap before parsing. */
function stripCodeFences(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  return (fenced ? fenced[1] : raw).trim()
}

/** Calls generate() and parses the result as JSON, per the project's strict-JSON contract. */
export async function generateJSON<T>(system: string, user: string): Promise<T> {
  const raw = await generate(system, user)
  try {
    return JSON.parse(stripCodeFences(raw)) as T
  } catch {
    throw new AIError('Model did not return valid JSON')
  }
}

/**
 * generateJSON for endpoints whose contract is a list of tweet strings.
 * Accepts the writer contract ({"variations": [...]} / {"thread": [...]}) or a bare array.
 */
export async function generateTweetArray(system: string, user: string): Promise<string[]> {
  const parsed = await generateJSON<unknown>(system, user)
  const list = Array.isArray(parsed)
    ? parsed
    : parsed !== null && typeof parsed === 'object'
      ? ((parsed as Record<string, unknown>).variations ??
        (parsed as Record<string, unknown>).thread)
      : undefined
  if (!Array.isArray(list)) {
    throw new AIError('Model returned JSON but not an array of tweets')
  }
  const tweets = list.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
  if (tweets.length === 0) {
    throw new AIError('Model returned an empty result')
  }
  return tweets
}
