import type { Content, PostSummary } from '../shared/types'

export type AdminPost = PostSummary & { content: Content; auto_slug: boolean }
export type AdminPostSummary = PostSummary & { views: number; comments: number }
export type Media = { media_id: number; original_name: string; url: string; size_bytes: number; used_in: number }

export type NamedValue = { name: string; value: number }
export type Change = { now: number; before: number }
export type Daily = { date: string; views: number; visitors: number }

export type Analytics = {
  totals: Record<'views' | 'visitors' | 'readSeconds' | 'likes' | 'comments' | 'shares', Change>
  daily: Daily[]
  sources: NamedValue[]
  devices: NamedValue[]
  depth: NamedValue[]
  shareNetworks: NamedValue[]
  topPosts: { post_id: number; title: string; views: number; likes: number; comments: number; shares: number }[]
  keywords: { name: string; posts: number; views: number }[]
  searches: { name: string; times: number; results: number }[]
}
