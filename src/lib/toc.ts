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
