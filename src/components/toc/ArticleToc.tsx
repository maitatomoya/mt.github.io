'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { blockBar, type TocHeading } from '@/lib/toc'

type NumberedHeading = TocHeading & { number: string }

type Props = {
  headings: NumberedHeading[]
  /** 本文の要素の id。読み進み率の計算に使う */
  articleId: string
  title?: string
  /** 読了時間（分） */
  minutes?: number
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

/** 進み具合を ▓▓▓░░░ 13% のブロック文字で出す */
function ProgressBlocks({ progress, testId }: { progress: number; testId: string }) {
  const { filled, empty, percent } = blockBar(progress)
  return (
    <div
      role="progressbar"
      aria-label="読み進み"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      data-testid={testId}
      data-progress={percent}
      className="whitespace-nowrap font-mono text-[13px] leading-none tracking-[-0.04em]"
    >
      <span className="text-gray-100">{filled}</span>
      <span className="text-gray-600">{empty}</span>
      <span className="ml-2 tracking-normal text-gray-400">{percent}%</span>
    </div>
  )
}

/** 今の章の番号。h3 を読んでいるときも親の h2 の番号になる */
function activeSectionOf(headings: NumberedHeading[], activeIndex: number) {
  return activeIndex >= 0 ? headings[activeIndex].number : null
}

/** 目次の1行。claude.dev の TREE と同じく └ でつなぐ */
function TreeItem({
  heading,
  isActive,
  onJump,
}: {
  heading: NumberedHeading
  isActive: boolean
  onJump: (id: string) => void
}) {
  return (
    <li className={heading.level === 3 ? 'pl-[18px]' : ''}>
      <a
        href={`#${heading.id}`}
        title={heading.text}
        onClick={(e) => {
          e.preventDefault()
          onJump(heading.id)
        }}
        aria-current={isActive ? 'location' : undefined}
        className={`flex gap-2 py-[3px] font-mono text-[13px] leading-[18px] transition-colors ${
          isActive ? 'text-gray-50' : 'text-gray-400 hover:text-gray-200'
        }`}
      >
        <span aria-hidden className="shrink-0 text-gray-600">
          └
        </span>
        <span className="truncate">{heading.text}</span>
      </a>
    </li>
  )
}

function visibleTree(headings: NumberedHeading[], activeIndex: number) {
  const section = activeSectionOf(headings, activeIndex)
  // 小見出し(h3)は今の章のぶんだけ開く
  return headings.map((h, i) => ({ h, i })).filter(({ h }) => h.level === 2 || h.number === section)
}

/** 画面の広いとき: 記事の左に貼りつく列（タイトル・TREE・進み具合・読了時間） */
export function TocSidebar({ headings, articleId, title, minutes }: Props) {
  const { activeIndex, progress } = useReadingState(headings, articleId)
  const listRef = useRef<HTMLOListElement>(null)

  // 目次が長いとき、今の見出しが枠の外に出ないよう追いかける
  useEffect(() => {
    const list = listRef.current
    const link = list?.querySelector<HTMLElement>('a[aria-current]')
    if (!list || !link) return
    const box = list.getBoundingClientRect()
    const row = link.getBoundingClientRect()
    if (row.top < box.top || row.bottom > box.bottom) {
      list.scrollTop += row.top - box.top - box.height / 3
    }
  }, [activeIndex])

  return (
    <nav aria-label="目次" className="sticky top-20">
      <p className="mb-6 text-[15px] font-medium leading-snug text-gray-50">{title}</p>
      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-gray-500">Tree</p>
      <ol ref={listRef} className="max-h-[50vh] overflow-y-auto pr-1">
        {visibleTree(headings, activeIndex).map(({ h, i }) => (
          <TreeItem key={h.id} heading={h} isActive={i === activeIndex} onJump={jumpTo} />
        ))}
      </ol>
      <div className="mt-6">
        <ProgressBlocks progress={progress} testId="toc-progress" />
      </div>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-gray-500">
        {minutes} min read
      </p>
    </nav>
  )
}

/** 画面の狭いとき: ヘッダーの下に貼りつき、今の章と進み具合を出すバー。押すと TREE が開く */
export function TocBar({ headings, articleId }: Props) {
  const { activeIndex, progress } = useReadingState(headings, articleId)
  const [open, setOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const section = activeSectionOf(headings, activeIndex)
  const current = headings.find((h) => h.level === 2 && h.number === section) ?? null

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
      className="sticky top-14 z-40 -mx-4 mb-6 border-b border-gray-800 bg-[#141413] xl:hidden"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="toc-bar-list"
        className="flex w-full flex-col gap-2 px-4 py-3 text-left"
      >
        <span className="flex w-full items-center gap-2 font-mono text-[13px]">
          <span aria-hidden className="text-gray-600">
            └
          </span>
          <span className="flex-1 truncate text-gray-100">{current ? current.text : 'Tree'}</span>
          <svg
            aria-hidden
            className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
        <ProgressBlocks progress={progress} testId="toc-bar-progress" />
      </button>
      {open && (
        <ol
          id="toc-bar-list"
          className="absolute left-0 right-0 top-full max-h-[60vh] overflow-y-auto border-y border-gray-800 bg-[#141413] px-4 py-3 shadow-lg"
        >
          {visibleTree(headings, activeIndex).map(({ h, i }) => (
            <TreeItem
              key={h.id}
              heading={h}
              isActive={i === activeIndex}
              onJump={(id) => {
                close()
                jumpTo(id)
              }}
            />
          ))}
        </ol>
      )}
    </div>
  )
}
