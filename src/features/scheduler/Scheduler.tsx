import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { db, type ScheduledPost } from '../../lib/db'
import { addToQueue, publishPost, reschedulePost } from '../../lib/schedule'
import { QueueList } from './QueueList'
import { WeekCalendar } from './WeekCalendar'
import { RescheduleModal } from './RescheduleModal'
import { ThreadModal } from './ThreadModal'
import { useDuePosts } from './useDuePosts'

type View = 'queue' | 'calendar'

export function Scheduler() {
  const [view, setView] = useState<View>('queue')
  const [draftText, setDraftText] = useState('')
  const [rescheduling, setRescheduling] = useState<ScheduledPost | null>(null)
  const [threadTweets, setThreadTweets] = useState<string[] | null>(null)
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  const posts = useLiveQuery(() => db.scheduledPosts.orderBy('scheduledFor').toArray(), [])
  const { due, now } = useDuePosts(posts)

  async function handleAddToQueue() {
    if (!draftText.trim()) return
    await addToQueue(draftText.trim())
    setDraftText('')
  }

  async function publish(post: ScheduledPost) {
    await publishPost(post)
    if (post.thread && post.thread.length > 1) setThreadTweets(post.thread)
  }

  async function saveReschedule(scheduledFor: number) {
    if (!rescheduling) return
    await reschedulePost(rescheduling.id, scheduledFor)
    setRescheduling(null)
  }

  async function skip(id: string) {
    await db.scheduledPosts.update(id, { status: 'skipped' })
  }

  async function remove(id: string) {
    await db.scheduledPosts.delete(id)
  }

  async function enableReminders() {
    setNotifPermission(await Notification.requestPermission())
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {due.length > 0 && (
        <div className="flex items-center justify-between rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          <span>
            {due.length} post{due.length > 1 ? 's' : ''} due now
          </span>
          {view !== 'queue' && (
            <button onClick={() => setView('queue')} className="text-xs underline hover:text-amber-200">
              View queue
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-md border border-zinc-800 p-0.5">
          {(['queue', 'calendar'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded px-3 py-1 text-sm font-medium capitalize ${
                view === v ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        {notifPermission === 'default' && (
          <Button variant="ghost" onClick={enableReminders}>
            🔔 Enable reminders
          </Button>
        )}
        {notifPermission === 'granted' && <span className="text-xs text-zinc-500">🔔 Reminders on</span>}
        {notifPermission === 'denied' && <span className="text-xs text-zinc-600">Reminders blocked in browser</span>}
      </div>

      {view === 'queue' ? (
        <div className="space-y-4">
          <Card className="space-y-3">
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Add a post to the queue — it auto-slots into your next preferred time..."
              rows={3}
              className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            <Button onClick={handleAddToQueue} disabled={!draftText.trim()}>
              Add to queue
            </Button>
          </Card>
          <QueueList
            posts={posts ?? []}
            now={now}
            onPublish={publish}
            onReschedule={setRescheduling}
            onSkip={skip}
            onDelete={remove}
          />
        </div>
      ) : (
        <WeekCalendar
          posts={posts ?? []}
          onMove={(post, ts) => reschedulePost(post.id, ts)}
          onSelect={setRescheduling}
        />
      )}

      {rescheduling && (
        <RescheduleModal
          key={rescheduling.id}
          post={rescheduling}
          onSave={saveReschedule}
          onClose={() => setRescheduling(null)}
        />
      )}
      {threadTweets && <ThreadModal tweets={threadTweets} onClose={() => setThreadTweets(null)} />}
    </div>
  )
}
