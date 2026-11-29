import type { Metadata } from 'next'

export const SITE_NAME = 'Maita Tomoya Dev IO'
export const SITE_DESCRIPTION = '技術記事や学習記録を掲載しています。'
export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://mt-dev-io.pages.dev'

interface PageMetadataInput {
  /** サイト内のパス。trailingSlash: true に合わせて末尾は「/」で終える(例: /blog/foo/) */
  path: string
  /** ページ固有のタイトル。省略するとサイト名だけになる */
  title?: string
  description?: string
  /** 記事ページは article、それ以外は website */
  type?: 'website' | 'article'
}

/**
 * ページごとの og:url と canonical を、そのページ自身のURLにしたメタデータを作る。
 *
 * Next.js のメタデータは openGraph をオブジェクト単位で上書きするため、
 * 子ページで openGraph を書くとレイアウトの siteName や locale が消える。
 * そのため共通の値もここで毎回入れ直す。
 */
export function buildPageMetadata({
  path,
  title,
  description = SITE_DESCRIPTION,
  type = 'website',
}: PageMetadataInput): Metadata {
  const ogTitle = title ? `${title} - ${SITE_NAME}` : SITE_NAME

  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: ogTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'ja_JP',
      type,
    },
  }
}
