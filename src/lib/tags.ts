/**
 * タグ名からURLに使う名前(スラッグ)を作る。
 *
 * タグ名の「/」(例: CI/CD)をそのままURLに入れると階層の区切りとして扱われ、
 * 静的に出力したページに届かず404になる。そのため「-」に置き換える。
 */
export function tagToSlug(tag: string): string {
  return tag.replace(/\//g, '-')
}

/** タグ別ページへのパス。trailingSlash: true に合わせて末尾は「/」で終える */
export function tagPath(tag: string): string {
  return `/blog/tags/${encodeURIComponent(tagToSlug(tag))}/`
}

/** スラッグから元のタグ名を探す。見つからなければ undefined */
export function findTagBySlug(tags: string[], slug: string): string | undefined {
  return tags.find((tag) => tagToSlug(tag) === slug)
}
