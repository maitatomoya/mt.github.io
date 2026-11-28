// 記事HTMLから目次用の見出し（h2・h3）を取り出す。
// 見出しの id は posts.ts の rehype-slug が付けたものをそのまま使う。

export type TocHeading = {
  id: string
  text: string
  level: 2 | 3
}

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' ',
}

function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|nbsp|#39|#x27);/g, (m) => ENTITY_MAP[m] ?? m)
}

export function extractHeadings(html: string): TocHeading[] {
  const headings: TocHeading[] = []
  const re = /<h([23])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g
  let match: RegExpExecArray | null
  while ((match = re.exec(html)) !== null) {
    const text = decodeEntities(match[3].replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim()
    if (!text) continue
    headings.push({ id: match[2], text, level: Number(match[1]) as 2 | 3 })
  }
  return headings
}

// h2 に 01, 02 ... の番号を振る。h3 は直前の h2 の番号を引き継ぐ。
export function numberHeadings(headings: TocHeading[]) {
  let count = 0
  return headings.map((h) => {
    if (h.level === 2) count += 1
    return { ...h, number: String(Math.max(count, 1)).padStart(2, '0') }
  })
}

// 読了時間（分）。日本語は1分あたり約500文字で数える。コードやタグは文字数に含めない
export function estimateReadingMinutes(html: string, charsPerMinute = 500): number {
  const text = html
    .replace(/<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, '')
  return Math.max(1, Math.ceil(text.length / charsPerMinute))
}

// 進み具合を ▓ と ░ の文字列で表す（claude.dev の記事ページと同じ見せ方）
export function blockBar(progress: number, width = 28) {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0))
  const filled = Math.round(p * width)
  return {
    filled: '▓'.repeat(filled),
    empty: '░'.repeat(width - filled),
    percent: Math.round(p * 100),
  }
}
