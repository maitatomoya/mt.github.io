import { describe, expect, it } from 'vitest'
import { findTagBySlug, tagPath, tagToSlug } from '@/lib/tags'

describe('tagToSlug', () => {
  it('「/」を「-」に置き換える', () => {
    expect(tagToSlug('CI/CD')).toBe('CI-CD')
    expect(tagToSlug('shadcn/ui')).toBe('shadcn-ui')
  })

  it('「/」を含まないタグはそのまま返す', () => {
    expect(tagToSlug('フロントエンド')).toBe('フロントエンド')
  })
})

describe('tagPath', () => {
  it('日本語のタグはエンコードし、末尾を「/」で終える', () => {
    expect(tagPath('設計')).toBe('/blog/tags/%E8%A8%AD%E8%A8%88/')
  })

  it('「/」を含むタグも1階層のパスになる', () => {
    expect(tagPath('Pub/Sub')).toBe('/blog/tags/Pub-Sub/')
  })
})

describe('findTagBySlug', () => {
  it('スラッグから元のタグ名を返す', () => {
    expect(findTagBySlug(['CI/CD', 'AWS'], 'CI-CD')).toBe('CI/CD')
  })

  it('見つからなければ undefined を返す', () => {
    expect(findTagBySlug(['AWS'], 'GCP')).toBeUndefined()
  })
})
