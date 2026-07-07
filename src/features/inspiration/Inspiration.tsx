import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import seedData from '../../data/inspiration.seed.json'
import { db, getSettings, type Inspiration as InspirationItem } from '../../lib/db'
import { generateJSON, AIError } from '../../lib/ai'
import { inspirationPrompts } from '../../lib/prompts'
import { createId } from '../../lib/id'

const seed = seedData as InspirationItem[]

type Props = {
  onUseTemplate: (template: string) => void
}

export function Inspiration({ onUseTemplate }: Props) {
  const [category, setCategory] = useState<string>('All')
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [generated, setGenerated] = useState<Record<string, string[]>>({})
  const settings = useLiveQuery(getSettings, [])

  const categories = useMemo(() => ['All', ...new Set(seed.map((i) => i.category))], [])
  const items = category === 'All' ? seed : seed.filter((i) => i.category === category)

  async function generateSimilar(item: InspirationItem) {
    setLoadingId(item.id)
    setError(null)
    try {
      const ctx = { niche: settings?.niche ?? '', voiceExamples: settings?.voiceExamples ?? [] }
      const prompt = inspirationPrompts.generateSimilar(item.template, item.example, ctx)
      const result = await generateJSON<{ variations: string[] }>(prompt.system, prompt.user)
      setGenerated((g) => ({ ...g, [item.id]: result.variations }))
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Something went wrong generating this.')
    } finally {
      setLoadingId(null)
    }
  }

  async function saveDraft(text: string) {
    await db.drafts.add({ id: createId(), text, createdAt: Date.now(), source: 'inspiration' })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              category === c ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-md border border-red-900 bg-red-950 p-3 text-sm text-red-300">{error}</div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-sky-400">{item.format}</span>
              <span className="text-xs text-zinc-500">{item.category}</span>
            </div>
            <p className="whitespace-pre-wrap text-sm text-zinc-100">{item.example}</p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onUseTemplate(item.template)}>
                Use template
              </Button>
              <Button variant="ghost" onClick={() => generateSimilar(item)} disabled={loadingId === item.id}>
                {loadingId === item.id ? 'Generating…' : 'Generate 5 like this'}
              </Button>
            </div>

            {generated[item.id] && (
              <div className="space-y-2 border-t border-zinc-800 pt-2">
                {generated[item.id].map((v, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 rounded bg-zinc-950 p-2">
                    <p className="whitespace-pre-wrap text-sm text-zinc-200">{v}</p>
                    <Button variant="ghost" onClick={() => saveDraft(v)}>
                      Save
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
