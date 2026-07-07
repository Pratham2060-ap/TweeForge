import { db, getSettings, type ScheduledPost } from './db'
import { createId } from './id'

/**
 * Finds the next preferred-time slot that isn't already taken by a queued post,
 * scanning up to 30 days ahead.
 */
export async function nextFreeSlot(): Promise<number> {
  const settings = await getSettings()
  const times = [...(settings.preferredTimes.length ? settings.preferredTimes : ['09:00'])].sort()
  const queued = await db.scheduledPosts.where('status').equals('queued').toArray()
  const taken = new Set(queued.map((p) => p.scheduledFor))

  const now = new Date()
  for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
    for (const t of times) {
      const [h, m] = t.split(':').map(Number)
      const candidate = new Date(now)
      candidate.setDate(now.getDate() + dayOffset)
      candidate.setHours(h, m, 0, 0)
      const ts = candidate.getTime()
      if (ts > now.getTime() && !taken.has(ts)) {
        return ts
      }
    }
  }
  return now.getTime() + 24 * 60 * 60 * 1000
}

export function xIntentUrl(text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`
}

/** Opens the X compose intent for the post's first tweet and marks it posted. */
export async function publishPost(post: ScheduledPost): Promise<void> {
  window.open(xIntentUrl(post.thread?.[0] ?? post.text), '_blank', 'noopener,noreferrer')
  await db.scheduledPosts.update(post.id, { status: 'posted' })
}

/** Moves a post to a new time; also re-queues skipped posts. */
export async function reschedulePost(id: string, scheduledFor: number): Promise<void> {
  await db.scheduledPosts.update(id, { scheduledFor, status: 'queued' })
}

/** Queues a post (or thread) into the next free preferred-time slot. */
export async function addToQueue(text: string, thread?: string[]): Promise<ScheduledPost> {
  const post: ScheduledPost = {
    id: createId(),
    text,
    scheduledFor: await nextFreeSlot(),
    status: 'queued',
    ...(thread && thread.length > 1 ? { thread } : {}),
  }
  await db.scheduledPosts.add(post)
  return post
}
