import { useState } from 'react'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { generateJSON, AIError } from '../../lib/ai'
import { predictorPrompts } from '../../lib/prompts'

type Prediction = { score: number; breakdown: Record<string, number>; fixes: string[] }

type Props = {
  initialText?: string
}

export function Predictor({ initialText = '' }: Props) {
  const [text, setText] = useState(initialText)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [prediction, setPrediction] = useState<Prediction | null>(null)

  async function handlePredict() {
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    setPrediction(null)
    try {
      const prompt = predictorPrompts.score(text)
      const result = await generateJSON<Prediction>(prompt.system, prompt.user)
      setPrediction(result)
    } catch (e) {
      setError(e instanceof AIError ? e.message : 'Something went wrong scoring this.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a draft to score..."
          rows={4}
          className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
        />
        <Button onClick={handlePredict} disabled={loading || !text.trim()}>
          {loading ? 'Scoring…' : 'Predict'}
        </Button>
      </Card>

      {error && (
        <div className="rounded-md border border-red-900 bg-red-950 p-3 text-sm text-red-300">{error}</div>
      )}

      {prediction && (
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="text-4xl font-bold text-sky-400">{prediction.score}</div>
            <span className="text-sm text-zinc-500">/ 100</span>
          </div>

          <div className="space-y-1">
            {Object.entries(prediction.breakdown).map(([label, value]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-xs capitalize text-zinc-400">{label}</span>
                <div className="h-2 flex-1 rounded-full bg-zinc-800">
                  <div className="h-2 rounded-full bg-sky-500" style={{ width: `${value}%` }} />
                </div>
                <span className="w-8 text-right text-xs text-zinc-500">{value}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 border-t border-zinc-800 pt-3">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Fixes</p>
            <ul className="list-inside list-disc space-y-1 text-sm text-zinc-200">
              {prediction.fixes.map((fix, i) => (
                <li key={i}>{fix}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </div>
  )
}
