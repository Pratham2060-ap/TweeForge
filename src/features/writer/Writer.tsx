import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { db, getSettings } from '../../lib/db'
import { generateTweetArray, AIError } from '../../lib/ai'
import { writerPrompts } from '../../lib/prompts'
import { createId } from '../../lib/id'
import { addToQueue } from '../../lib/schedule'

type Mode = 'write' | 'rewrite' | 'finish' | 'thread'

const ACTIONS: { id: Mode; label: string; hint: string }[] = [
  { id: 'write', label: 'Write', hint: 'Turn an idea into 3 tweets' },
  { id: 'rewrite', label: 'Rewrite', hint: 'Make a tweet sharper, 3 ways' },
  { id: 'finish', label: 'Finish', hint: 'Complete a half-written tweet, 3 ways' },
  { id: 'thread', label: 'Thread', hint: 'Expand an idea into a full thread' },
]

type Result =
  | { kind: 'variations'; mode: Mode; items: string[] }
  | { kind: 'thread'; tweets: string[] }

/** Transient per-card confirmation after Copy / Save / Queue. */
type CardFeedback = { index: number; message: string }

export function Writer({ initialText = '' }: { initialText?: string }) {
  const [input, setInput] = useState(initialText)
  const [busy, setBusy] = useState<Mode | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [feedback, setFeedback] = useState<CardFeedback | null>(null)

  const settings = useLiveQuery(getSettings, [])

  function flash(index: number, message: string) {
    setFeedback({ index, message })
    setTimeout(() => setFeedback((f) => (f?.index === index ? null : f)), 2000)
  }

  async function run(mode: Mode) {
    const text = input.trim()
    if (!text || busy) return
    setBusy(mode)
    setError(null)
    setResult(null)
    setFeedback(null)

    try {
      const ctx = {
        niche: settings?.niche ?? '',
        voiceExamples: settings?.voiceExamples ?? [],
      }
      const prompt =
        mode === 'write'
          ? writerPrompts.write(text, ctx)
          : mode === 'rewrite'
            ? writerPrompts.rewrite(text, ctx)
            : mode === 'finish'
              ? writerPrompts.finish(text, ctx)
              : writerPrompts.thread(text, ctx)

      const tweets = await generateTweetArray(prompt.system, prompt.user)
      setResult(
        mode === 'thread'
          ? { kind: 'thread', tweets }
          : { kind: 'variations', mode, items: tweets.slice(0, 3) },
      )
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(null)
    }
  }

  async function copyText(text: string, index: number) {
    await navigator.clipboard.writeText(text)
    flash(index, 'Copied')
  }

  async function saveDraft(text: string, index: number, mode?: Mode) {
    await db.drafts.add({
      id: createId(),
      text,
      createdAt: Date.now(),
      source: mode === 'rewrite' ? 'rewrite' : 'writer',
    })
    flash(index, 'Saved to drafts')
  }

  async function sendToScheduler(text: string, index: number, thread?: string[]) {
    const post = await addToQueue(text, thread)
    flash(index, `Queued for ${new Date(post.scheduledFor).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`)
  }

  const canGenerate = input.trim().length > 0 && !busy

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Drop an idea, a topic, a rough tweet, or a half-finished draft…"
          rows={5}
          className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          {ACTIONS.map((a) => (
            <Button
              key={a.id}
              onClick={() => run(a.id)}
              disabled={!canGenerate}
              variant={busy === a.id ? 'primary' : 'secondary'}
              title={a.hint}
            >
              {busy === a.id ? 'Generating…' : a.label}
            </Button>
          ))}
          <span className="ml-auto text-xs text-zinc-500">{input.length} chars</span>
        </div>
      </Card>

      {error && (
        <div className="rounded-md border border-red-900 bg-red-950 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {result?.kind === 'variations' && (
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            3 variations — pick your favorite
          </h2>
          {result.items.map((v, i) => (
            <Card key={i} className="space-y-3">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">{v}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" onClick={() => copyText(v, i)}>
                  Copy
                </Button>
                <Button variant="secondary" onClick={() => saveDraft(v, i, result.mode)}>
                  Save as draft
                </Button>
                <Button variant="secondary" onClick={() => sendToScheduler(v, i)}>
                  Send to Scheduler
                </Button>
                <span className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
                  {feedback?.index === i && <span className="text-sky-400">{feedback.message}</span>}
                  <span className={v.length > 280 ? 'text-red-400' : ''}>{v.length}/280</span>
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {result?.kind === 'thread' && (
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Thread — {result.tweets.length} tweets
          </h2>
          <Card className="space-y-4">
            {result.tweets.map((t, i) => (
              <div key={i} className="flex gap-3">
                <span className="mt-0.5 text-xs font-medium text-zinc-500">
                  {i + 1}/{result.tweets.length}
                </span>
                <p className="flex-1 whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">{t}</p>
                <span className={`text-xs ${t.length > 280 ? 'text-red-400' : 'text-zinc-600'}`}>
                  {t.length}
                </span>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
              <Button variant="secondary" onClick={() => copyText(result.tweets.join('\n\n'), -1)}>
                Copy all
              </Button>
              <Button variant="secondary" onClick={() => saveDraft(result.tweets.join('\n\n'), -1)}>
                Save as draft
              </Button>
              <Button
                variant="secondary"
                onClick={() => sendToScheduler(result.tweets[0], -1, result.tweets)}
              >
                Send to Scheduler
              </Button>
              {feedback?.index === -1 && (
                <span className="ml-auto text-xs text-sky-400">{feedback.message}</span>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
