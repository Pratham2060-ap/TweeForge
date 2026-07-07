import { useEffect, useMemo, useRef, useState } from 'react'
import type { ScheduledPost } from '../../lib/db'

/**
 * Tracks which queued posts are due (scheduledFor <= now, re-checked every 30s)
 * and fires a one-time browser notification per due post when permission is granted.
 */
export function useDuePosts(posts: ScheduledPost[] | undefined) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const due = useMemo(
    () => (posts ?? []).filter((p) => p.status === 'queued' && p.scheduledFor <= now),
    [posts, now],
  )

  const notified = useRef(new Set<string>())
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const post of due) {
      if (notified.current.has(post.id)) continue
      notified.current.add(post.id)
      try {
        new Notification('TweetForge: post due', { body: post.text.slice(0, 120) })
      } catch {
        // Notification construction can throw on some platforms; the banner still shows.
      }
    }
  }, [due])

  return { due, now }
}
