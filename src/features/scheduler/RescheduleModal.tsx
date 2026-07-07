import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { Button } from '../../components/Button'
import type { ScheduledPost } from '../../lib/db'
import { toDatetimeLocal } from './dates'

type Props = {
  post: ScheduledPost
  onSave: (scheduledFor: number) => void
  onClose: () => void
}

export function RescheduleModal({ post, onSave, onClose }: Props) {
  const [value, setValue] = useState(() => toDatetimeLocal(post.scheduledFor))
  const parsed = new Date(value).getTime()
  const valid = !Number.isNaN(parsed)

  return (
    <Modal open onClose={onClose} title="Reschedule">
      <div className="space-y-3">
        <p className="line-clamp-2 text-sm text-zinc-400">{post.text}</p>
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-sm text-zinc-100 focus:border-sky-500 focus:outline-none [color-scheme:dark]"
        />
        <Button disabled={!valid} onClick={() => onSave(parsed)} className="w-full">
          Save
        </Button>
      </div>
    </Modal>
  )
}
