import { useEffect, useState } from 'react'
import { Writer } from './features/writer/Writer'
import { Scheduler } from './features/scheduler/Scheduler'
import { Inspiration } from './features/inspiration/Inspiration'
import { Predictor } from './features/predictor/Predictor'
import { SettingsPanel } from './components/SettingsPanel'
import seedData from './data/inspiration.seed.json'
import { db, type Inspiration as InspirationItem } from './lib/db'

type Tab = 'writer' | 'scheduler' | 'inspiration' | 'predictor'

const TABS: { id: Tab; label: string }[] = [
  { id: 'writer', label: 'Writer' },
  { id: 'scheduler', label: 'Scheduler' },
  { id: 'inspiration', label: 'Inspiration' },
  { id: 'predictor', label: 'Predictor' },
]

async function ensureInspirationSeeded() {
  const count = await db.inspiration.count()
  if (count === 0) {
    await db.inspiration.bulkAdd(seedData as InspirationItem[])
  }
}

export default function App() {
  const [tab, setTab] = useState<Tab>('writer')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [templateSeed, setTemplateSeed] = useState('')

  useEffect(() => {
    ensureInspirationSeeded()
  }, [])

  function useTemplate(template: string) {
    setTemplateSeed(template)
    setTab('writer')
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-semibold">TweetForge</h1>
          <button
            onClick={() => setSettingsOpen(true)}
            className="rounded-md p-2 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            aria-label="Settings"
          >
            ⚙
          </button>
        </div>
        <nav className="mx-auto flex max-w-2xl gap-1 px-4 pb-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === t.id ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="px-4 py-6">
        {tab === 'writer' && <Writer key={templateSeed} initialText={templateSeed} />}
        {tab === 'scheduler' && <Scheduler />}
        {tab === 'inspiration' && <Inspiration onUseTemplate={useTemplate} />}
        {tab === 'predictor' && <Predictor />}
      </main>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
