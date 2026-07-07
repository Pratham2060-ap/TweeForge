import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { Button } from '../../components/Button'

type Props = {
  tweets: string[]
  onClose: () => void
}

export function ThreadModal({ tweets, onClose }: Props) {
  const [copied, setCopied] = useState<number | null>(null)

  async function copy(text: string, index: number) {
    await navigator.clipboard.writeText(text)
    setCopied(index)
    setTimeout(() => setCopied((c) => (c === index ? null : c)), 1500)
  }

  return (
    <Modal open onClose={onClose} title="Finish your thread">
      <p className="mb-3 text-xs text-zinc-400">
        Tweet 1 opened in X. Post it, then reply to it with each tweet below, in order.
      </p>
      <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
        {tweets.map((tweet, i) => (
          <div key={i} className="rounded-md border border-zinc-800 bg-zinc-950 p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">
                Tweet {i + 1}
                {i === 0 && ' — opened in X'}
              </span>
              {i > 0 && (
                <Button variant="ghost" onClick={() => copy(tweet, i)}>
                  {copied === i ? 'Copied ✓' : 'Copy'}
                </Button>
              )}
            </div>
            <p className="whitespace-pre-wrap text-sm text-zinc-100">{tweet}</p>
          </div>
        ))}
      </div>
    </Modal>
  )
}
