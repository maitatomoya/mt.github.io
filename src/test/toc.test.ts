import { describe, it, expect } from 'vitest'
import { blockBar, estimateReadingMinutes, extractHeadings, numberHeadings } from '@/lib/toc'
import { getAllPostSlugs, getPostData } from '@/lib/posts'

describe('toc', () => {
  it('h2とh3をidとテキストつきで取り出す', () => {
    const html =
      '<h1 id="t">題</h1><h2 id="a">はじめに</h2><p>x</p><h3 id="b"><code>npm</code> &amp; 使い方</h3><h4 id="c">深い</h4><h2 id="d">まとめ</h2>'
    expect(extractHeadings(html)).toEqual([
      { id: 'a', text: 'はじめに', level: 2 },
      { id: 'b', text: 'npm & 使い方', level: 3 },
      { id: 'd', text: 'まとめ', level: 2 },
    ])
  })

  it('idの無い見出しは拾わない', () => {
    expect(extractHeadings('<h2>無し</h2>')).toEqual([])
  })

  it('h2に2桁の番号を振り、h3は親の番号を引き継ぐ', () => {
    const numbered = numberHeadings([
      { id: 'a', text: 'A', level: 2 },
      { id: 'b', text: 'B', level: 3 },
      { id: 'c', text: 'C', level: 2 },
    ])
    expect(numbered.map((h) => h.number)).toEqual(['01', '01', '02'])
  })

  it('実際の記事で、目次のidが本文に必ず存在する', async () => {
    const slugs = getAllPostSlugs().slice(0, 15)
    for (const { slug } of slugs) {
      const post = await getPostData(slug)
      const headings = extractHeadings(post.contentHtml)
      const ids = headings.map((h) => h.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const id of ids) {
        expect(post.contentHtml).toContain(`id="${id}"`)
      }
    }
  })

  it('進み具合を▓と░の文字列にする', () => {
    expect(blockBar(0)).toEqual({ filled: '', empty: '░'.repeat(28), percent: 0 })
    expect(blockBar(0.5, 10)).toEqual({ filled: '▓▓▓▓▓', empty: '░░░░░', percent: 50 })
    expect(blockBar(1.5, 4)).toEqual({ filled: '▓▓▓▓', empty: '', percent: 100 })
    expect(blockBar(Number.NaN, 4).percent).toBe(0)
  })

  it('読了時間はコードを除いた文字数から数え、最低1分', () => {
    expect(estimateReadingMinutes('<p>短い</p>')).toBe(1)
    const long = '<p>' + 'あ'.repeat(1200) + '</p><pre><code>' + 'x'.repeat(5000) + '</code></pre>'
    expect(estimateReadingMinutes(long)).toBe(3)
  })
})
