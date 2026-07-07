import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Modal } from './Modal'
import { Button } from './Button'
import { db, getSettings, DEFAULT_SETTINGS, type Settings } from '../lib/db'

type Props = {
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ open, onClose }: Props) {
  const stored = useLiveQuery(getSettings, [])
  const [form, setForm] = useState<Settings>(DEFAULT_SETTINGS)

  useEffect(() => {
    if (stored) setForm(stored)
  }, [stored])

  async function save() {
    await db.settings.put(form)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Settings">
      <div className="space-y-3">
        <label className="block text-xs font-medium text-zinc-400">
          Provider
          <select
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value as Settings['provider'] })}
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 focus:border-sky-500 focus:outline-none"
          >
            <option value="anthropic">Anthropic</option>
            <option value="openai">OpenAI</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-zinc-400">
          Model
          <input
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-zinc-400">
          API key
          <input
            type="password"
            value={form.apiKey}
            onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-zinc-400">
          Niche
          <input
            value={form.niche}
            onChange={(e) => setForm({ ...form, niche: e.target.value })}
            placeholder="e.g. indie SaaS, fitness, personal finance"
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-zinc-400">
          Voice examples (one per line)
          <textarea
            value={form.voiceExamples.join('\n')}
            onChange={(e) =>
              setForm({ ...form, voiceExamples: e.target.value.split('\n').filter(Boolean) })
            }
            rows={4}
            className="mt-1 w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-zinc-400">
          Preferred posting times (comma-separated, 24h)
          <input
            value={form.preferredTimes.join(', ')}
            onChange={(e) =>
              setForm({
                ...form,
                preferredTimes: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
              })
            }
            placeholder="09:00, 13:00, 17:00"
            className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <Button onClick={save} className="w-full">
          Save
        </Button>
      </div>
    </Modal>
  )
}
