import Link from 'next/link'
import { getAllTags, getPostsByTag } from '@/lib/posts'
import { notFound } from 'next/navigation'
import { buildPageMetadata } from '@/lib/metadata'
import { findTagBySlug, tagPath, tagToSlug } from '@/lib/tags'

interface PageProps {
  params: Promise<{ tag: string }>
}

export async function generateStaticParams() {
  const tags = getAllTags()
  // スラッグはエンコードせずに渡す。ここで encodeURIComponent すると Next.js 側の変換と二重になり、
  // 日本語などのタグのページが記事0件と判定されて404になる
  return tags.map(({ tag }) => ({ tag: tagToSlug(tag) }))
}

/** URLの値(エンコード済みのこともある)から元のタグ名を探す */
function resolveTag(param: string): string | undefined {
  const tags = getAllTags().map(({ tag }) => tag)
  return findTagBySlug(tags, decodeURIComponent(param))
}

export async function generateMetadata({ params }: PageProps) {
  const tag = resolveTag((await params).tag)
  if (!tag) return {}
  return buildPageMetadata({ path: tagPath(tag), title: `${tag} の記事一覧` })
}

export default async function TagPage({ params }: PageProps) {
  const decodedTag = resolveTag((await params).tag)
  if (!decodedTag) notFound()
  const posts = getPostsByTag(decodedTag)

  if (posts.length === 0) {
    notFound()
  }

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <nav className="mb-6">
        <Link
          href="/blog/tags"
          className="text-blue-400 hover:text-blue-300 hover:underline text-sm"
        >
          ← タグ一覧へ
        </Link>
      </nav>

      <h1 className="text-3xl font-bold mb-2">
        <span className="text-blue-400">{decodedTag}</span> の記事
      </h1>
      <p className="text-gray-500 text-sm mb-8">{posts.length}件の記事</p>

      <ul className="space-y-4">
        {posts.map((post) => (
          <li key={post.slug} className="border-b border-gray-700 pb-4">
            <Link
              href={`/blog/${post.slug}`}
              className="text-blue-400 hover:text-blue-300 hover:underline text-lg"
            >
              <span className="text-green-600">#{post.id}</span> {post.title}
            </Link>
            <p className="text-gray-500 text-sm mt-1">
              {post.update
                ? `作成日時: ${post.create}、更新日時: ${post.update}`
                : `作成日時: ${post.create}`}
            </p>
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {post.tags.map((t, index) => (
                  <Link
                    key={index}
                    href={tagPath(t)}
                    className={`px-2 py-0.5 rounded text-xs ${
                      t === decodedTag
                        ? 'bg-blue-900 text-blue-300'
                        : 'bg-gray-800 text-gray-300 hover:text-blue-300'
                    }`}
                  >
                    {t}
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
