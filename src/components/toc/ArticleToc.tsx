'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { TocHeading } from '@/lib/toc'

type NumberedHeading = TocHeading & { number: string }

type Props = {
  headings: NumberedHeading[]
  /** 本文の要素の id。読み進み率の計算に使う */
  articleId: string
}

// ヘッダー(56px)＋上のバー分。この線を越えた見出しを「今読んでいる見出し」とみなす
const ACTIVE_OFFSET = 120

function useReadingState(headings: NumberedHeading[], articleId: string) {
  const [activeIndex, setActiveIndex] = useState(-1)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let index = -1
      for (let i = 0; i < headings.length; i++) {
        const el = document.getElementById(headings[i].id)
        if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET) index = i
        else if (el) break
      }
      setActiveIndex(index)

      const article = document.getElementById(articleId)
      if (article) {
        const rect = article.getBoundingClientRect()
        const total = rect.height - window.innerHeight + ACTIVE_OFFSET
        const read = ACTIVE_OFFSET - rect.top
        setProgress(total > 0 ? Math.min(1, Math.max(0, read / total)) : 1)
      }
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [headings, articleId])

  return { activeIndex, progress }
}

function jumpTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  history.replaceState(null, '', `#${encodeURIComponent(id)}`)
}

/** 画面の広いとき: 記事の左に貼りつく番号つき目次。左の線が読み進みに合わせて伸びる */
export function TocSidebar({ headings, articleId }: Props) {
  const { activeIndex, progress } = useReadingState(headings, articleId)
  const navRef = useRef<HTMLElement>(null)
  // 今読んでいる章の番号。小見出し(h3)はこの章のぶんだけ開いて見せる
  const activeSection = activeIndex >= 0 ? headings[activeIndex].number : null

  // 目次が長いとき、今の見出しが目次の枠の外に出ないよう追いかける
  useEffect(() => {
    const nav = navRef.current
    const link = nav?.querySelector<HTMLElement>('a[aria-current]')
    if (!nav || !link) return
    const navRect = nav.getBoundingClientRect()
    const linkRect = link.getBoundingClientRect()
    if (linkRect.top < navRect.top + 40 || linkRect.bottom > navRect.bottom - 40) {
      nav.scrollTop += linkRect.top - navRect.top - navRect.height / 3
    }
  }, [activeIndex])

  return (
    <nav
      ref={navRef}
      aria-label="目次"
      className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2"
    >
      <p className="mb-3 font-mono text-xs uppercase tracking-widest text-gray-500">Contents</p>
      <div className="relative pl-4">
        {/* 読み進みの線（土台と、伸びる部分） */}
        <span aria-hidden className="absolute left-0 top-0 h-full w-px bg-gray-800" />
        <span
          aria-hidden
          data-testid="toc-progress"
          className="absolute left-0 top-0 w-px bg-blue-400 transition-[height] duration-150 ease-out"
          style={{ height: `${progress * 100}%` }}
        />
        <ol className="space-y-0.5">
          {headings.map((h, i) => {
            const isActive = i === activeIndex
            const isRead = i < activeIndex
            const inSection = h.number === activeSection
            if (h.level === 3 && !inSection) return null
            return (
              <li key={h.id} className={h.level === 3 ? 'pl-7' : ''}>
                <a
                  href={`#${h.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jumpTo(h.id)
                  }}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group flex gap-3 rounded py-1.5 text-[13px] leading-snug transition-colors ${
                    isActive || (inSection && h.level === 2)
                      ? 'text-white'
                      : isRead
                        ? 'text-gray-400 hover:text-gray-200'
                        : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {h.level === 2 && (
                    <span
                      className={`shrink-0 font-mono text-xs leading-5 ${
                        inSection ? 'text-blue-400' : 'text-gray-600'
                      }`}
                    >
                      {h.number}
                    </span>
                  )}
                  <span className={h.level === 3 ? 'text-xs' : ''}>{h.text}</span>
                </a>
              </li>
            )
          })}
        </ol>
      </div>
    </nav>
  )
}

/** 画面の狭いとき: ヘッダーの下に貼りつき、今の見出しを出すバー。押すと目次が開く */
export function TocBar({ headings, articleId }: Props) {
  const { activeIndex, progress } = useReadingState(headings, articleId)
  const [open, setOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const current = activeIndex >= 0 ? headings[activeIndex] : null
  const currentSection = current
    ? current.level === 2
      ? current
      : [...headings.slice(0, activeIndex + 1)].reverse().find((h) => h.level === 2)
    : null

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [open, close])

  return (
    <div
      ref={barRef}
      className="sticky top-14 z-40 -mx-4 mb-6 xl:hidden border-b border-gray-800 bg-black/90 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="toc-bar-list"
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm"
      >
        <span className="font-mono text-xs text-blue-400">
          {currentSection ? currentSection.number : '--'}
        </span>
        <span className="flex-1 truncate text-gray-200">
          {currentSection ? currentSection.text : '目次'}
        </span>
        <svg
          aria-hidden
          className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {/* 読み進みの線（バーの下端で横に伸びる） */}
      <span
        aria-hidden
        data-testid="toc-bar-progress"
        className="absolute bottom-0 left-0 h-0.5 bg-blue-400 transition-[width] duration-150 ease-out"
        style={{ width: `${progress * 100}%` }}
      />
      {open && (
        <ol
          id="toc-bar-list"
          className="absolute left-0 right-0 top-full max-h-[60vh] overflow-y-auto border-y border-gray-800 bg-black px-4 py-2 shadow-lg"
        >
          {headings
            .filter((h) => h.level === 2)
            .map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    close()
                    jumpTo(h.id)
                  }}
                  aria-current={currentSection?.id === h.id ? 'location' : undefined}
                  className={`flex gap-3 border-b border-gray-900 py-2.5 text-sm last:border-0 ${
                    currentSection?.id === h.id ? 'text-white' : 'text-gray-400'
                  }`}
                >
                  <span className="font-mono text-xs leading-5 text-gray-600">{h.number}</span>
                  <span>{h.text}</span>
                </a>
              </li>
            ))}
        </ol>
      )}
    </div>
  )
}
