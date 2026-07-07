import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import type { ScheduledPost } from '../../lib/db'
import { formatSlot } from './dates'

type Props = {
  posts: ScheduledPost[]
  now: number
  onPublish: (post: ScheduledPost) => void
  onReschedule: (post: ScheduledPost) => void
  onSkip: (id: string) => void
  onDelete: (id: string) => void
}

export function QueueList({ posts, now, onPublish, onReschedule, onSkip, onDelete }: Props) {
  const queued = posts.filter((p) => p.status === 'queued')
  const history = posts
    .filter((p) => p.status !== 'queued')
    .sort((a, b) => b.scheduledFor - a.scheduledFor)

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {queued.length === 0 && (
          <p className="text-sm text-zinc-500">Nothing queued. Add a post above or send one from the Writer.</p>
        )}
        {queued.map((post) => {
          const isDue = post.scheduledFor <= now
          return (
            <Card key={post.id} className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className={isDue ? 'font-medium text-amber-400' : 'text-zinc-500'}>
                  {formatSlot(post.scheduledFor)}
                </span>
                {isDue && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-400">
                    Due now
                  </span>
                )}
                {post.thread && (
                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-medium text-sky-400">
                    Thread · {post.thread.length} tweets
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm text-zinc-100">{post.text}</p>
              <div className="flex gap-2">
                <Button onClick={() => onPublish(post)}>Publish</Button>
                <Button variant="secondary" onClick={() => onReschedule(post)}>
                  Reschedule
                </Button>
                <Button variant="ghost" onClick={() => onSkip(post.id)}>
                  Skip
                </Button>
                <Button variant="ghost" className="text-red-400 hover:text-red-300" onClick={() => onDelete(post.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      {history.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500">History</h2>
          {history.map((post) => (
            <Card key={post.id} className="space-y-2 opacity-60">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>{formatSlot(post.scheduledFor)}</span>
                <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-medium capitalize text-zinc-400">
                  {post.status}
                </span>
              </div>
              <p className="line-clamp-2 whitespace-pre-wrap text-sm text-zinc-300">{post.text}</p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => onReschedule(post)}>
                  Requeue
                </Button>
                <Button variant="ghost" className="text-red-400 hover:text-red-300" onClick={() => onDelete(post.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
