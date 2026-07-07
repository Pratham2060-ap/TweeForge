import Dexie, { type EntityTable } from 'dexie'

export type Draft = {
  id: string
  text: string
  createdAt: number
  source: 'writer' | 'rewrite' | 'inspiration'
}

export type ScheduledPost = {
  id: string
  text: string
  scheduledFor: number
  status: 'queued' | 'posted' | 'skipped'
  thread?: string[]
}

export type Inspiration = {
  id: string
  category: string
  format: string
  template: string
  example: string
}

export type Settings = {
  id: 'settings'
  apiKey: string
  provider: 'anthropic' | 'openai'
  model: string
  voiceExamples: string[]
  niche: string
  preferredTimes: string[]
}

class TweetForgeDB extends Dexie {
  drafts!: EntityTable<Draft, 'id'>
  scheduledPosts!: EntityTable<ScheduledPost, 'id'>
  inspiration!: EntityTable<Inspiration, 'id'>
  settings!: EntityTable<Settings, 'id'>

  constructor() {
    super('tweetforge')
    this.version(1).stores({
      drafts: 'id, createdAt, source',
      scheduledPosts: 'id, scheduledFor, status',
      inspiration: 'id, category',
      settings: 'id',
    })
  }
}

export const db = new TweetForgeDB()

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  apiKey: '',
  provider: 'anthropic',
  model: 'claude-sonnet-5',
  voiceExamples: [],
  niche: '',
  preferredTimes: ['09:00', '13:00', '17:00'],
}

export async function getSettings(): Promise<Settings> {
  const existing = await db.settings.get('settings')
  return existing ?? DEFAULT_SETTINGS
}
