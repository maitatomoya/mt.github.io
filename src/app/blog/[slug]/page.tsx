import type { Metadata } from 'next'
import { getAllPostSlugs, getPostData } from '@/lib/posts'
import { buildPageMetadata } from '@/lib/metadata'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import ScrollToTopButton from '@/components/ScrollToTopButton'
import MermaidClientWrapper from './MermaidClientWrapper'
import { estimateReadingMinutes, extractHeadings, numberHeadings } from '@/lib/toc'
import { TocBar, TocSidebar } from '@/components/toc/ArticleToc'

const ARTICLE_ID = 'article-body'

// 各記事の詳細ページのviewファイルです。

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function BlogPostPage(props: any) {
  const { slug } = await Promise.resolve(props.params)
  const post = await getPostData(slug).catch(() => null)

  if (!post) notFound()

  const headings = numberHeadings(extractHeadings(post.contentHtml))
  const hasToc = headings.length >= 2

  return (
    <div
      className={
        hasToc
          ? 'mx-auto max-w-6xl px-4 py-10 xl:grid xl:grid-cols-[18rem_minmax(0,48rem)] xl:justify-center xl:gap-16'
          : 'max-w-3xl mx-auto py-10 px-4'
      }
    >
      {hasToc && (
        <aside className="hidden xl:block">
          <TocSidebar
            headings={headings}
            articleId={ARTICLE_ID}
            title={post.title}
            minutes={estimateReadingMinutes(post.contentHtml)}
          />
        </aside>
      )}
      <div className="min-w-0">
        <h1 className="text-3xl font-bold mb-2">
          <span className="text-green-600">#{post.id}</span> {post.title}
        </h1>
        <ul className="list-none border-b border-gray-600 pb-4 mb-6">
          {post.create && <li className="text-gray-500 text-sm">作成日時: {post.create}</li>}
          {/* 更新日が存在する場合は表示する。存在しない場合は表示しない。 */}
          {post.update && <li className="text-gray-500 text-sm">更新日時: {post.update}</li>}
          {/* タグが存在する場合は表示する。存在しない場合は表示しない。 */}
          {post.tags && post.tags.length > 0 && (
            <li className="flex flex-wrap gap-2 mt-2">
              {post.tags.map((tag, index) => (
                <span key={index} className="px-2 py-1 bg-gray-800 text-gray-300 rounded text-xs">
                  {tag}
                </span>
              ))}
            </li>
          )}
        </ul>
        <nav className="mb-6 pb-4 border-b border-gray-700">
          <Link href="/blog" className="text-blue-400 hover:text-blue-300 hover:underline text-sm">
            ← 記事一覧へ
          </Link>
        </nav>
        {hasToc && <TocBar headings={headings} articleId={ARTICLE_ID} />}
        <article
          id={ARTICLE_ID}
          className="prose dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />
        <MermaidClientWrapper />
        <nav className="mt-8 pt-4 border-t border-gray-700">
          <Link href="/blog" className="text-blue-400 hover:text-blue-300 hover:underline text-sm">
            ← 記事一覧へ
          </Link>
        </nav>
        <ScrollToTopButton />
      </div>
    </div>
  )
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await props.params
  const post = await getPostData(slug).catch(() => null)
  return buildPageMetadata({
    path: `/blog/${slug}/`,
    title: post?.title,
    type: 'article',
  })
}

export async function generateStaticParams() {
  const slugs = getAllPostSlugs()
  return slugs.map(({ slug }) => ({ slug }))
}
