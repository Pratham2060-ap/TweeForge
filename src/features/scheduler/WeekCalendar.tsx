import { useState, type DragEvent } from 'react'
import { Button } from '../../components/Button'
import type { ScheduledPost } from '../../lib/db'
import { addDays, formatTime, isSameDay, moveToDay, startOfWeek } from './dates'

type Props = {
  posts: ScheduledPost[]
  /** Fired when a post is dragged to another day (time of day preserved). */
  onMove: (post: ScheduledPost, newScheduledFor: number) => void
  /** Fired when a queued/skipped post is clicked, to open the reschedule modal. */
  onSelect: (post: ScheduledPost) => void
}

export function WeekCalendar({ posts, onMove, onSelect }: Props) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(Date.now()))
  const [dragOverDay, setDragOverDay] = useState<number | null>(null)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const now = Date.now()

  const rangeLabel = `${new Date(weekStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${new Date(addDays(weekStart, 6)).toLocaleDateString([], { month: 'short', day: 'numeric' })}`

  function handleDrop(e: DragEvent, day: number) {
    e.preventDefault()
    setDragOverDay(null)
    const id = e.dataTransfer.getData('text/plain')
    const post = posts.find((p) => p.id === id)
    if (post) onMove(post, moveToDay(post.scheduledFor, day))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-300">{rangeLabel}</span>
        <div className="flex gap-1">
          <Button variant="ghost" onClick={() => setWeekStart((w) => addDays(w, -7))} aria-label="Previous week">
            ‹
          </Button>
          <Button variant="ghost" onClick={() => setWeekStart(startOfWeek(Date.now()))}>
            Today
          </Button>
          <Button variant="ghost" onClick={() => setWeekStart((w) => addDays(w, 7))} aria-label="Next week">
            ›
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dayPosts = posts
            .filter((p) => isSameDay(p.scheduledFor, day))
            .sort((a, b) => a.scheduledFor - b.scheduledFor)
          const isToday = isSameDay(day, now)
          return (
            <div
              key={day}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOverDay(day)
              }}
              onDragLeave={() => setDragOverDay((d) => (d === day ? null : d))}
              onDrop={(e) => handleDrop(e, day)}
              className={`min-h-40 rounded-lg border p-1.5 ${
                dragOverDay === day
                  ? 'border-sky-500 bg-sky-500/5'
                  : isToday
                    ? 'border-zinc-700 bg-zinc-900'
                    : 'border-zinc-800 bg-zinc-900/50'
              }`}
            >
              <div className={`mb-1.5 text-center text-xs ${isToday ? 'font-semibold text-sky-400' : 'text-zinc-500'}`}>
                {new Date(day).toLocaleDateString([], { weekday: 'short' })}{' '}
                {new Date(day).getDate()}
              </div>
              <div className="space-y-1">
                {dayPosts.map((post) => {
                  const queued = post.status === 'queued'
                  const isDue = queued && post.scheduledFor <= now
                  return (
                    <div
                      key={post.id}
                      draggable={queued}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', post.id)}
                      onClick={() => post.status !== 'posted' && onSelect(post)}
                      title={post.text}
                      className={`rounded-md border p-1.5 text-xs ${
                        queued
                          ? `cursor-grab border-zinc-700 bg-zinc-800 text-zinc-100 hover:border-sky-500 ${
                              isDue ? 'border-amber-500/50' : ''
                            }`
                          : 'cursor-pointer border-zinc-800 bg-zinc-900 text-zinc-500 opacity-60'
                      }`}
                    >
                      <div className={`font-medium ${isDue ? 'text-amber-400' : queued ? 'text-sky-400' : ''}`}>
                        {formatTime(post.scheduledFor)}
                        {post.status !== 'queued' && ` · ${post.status}`}
                      </div>
                      <p className="line-clamp-2 break-words">{post.text}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-zinc-600">
        Drag a queued post to another day to reschedule it (keeps its time). Click a post to pick an exact time.
      </p>
    </div>
  )
}
