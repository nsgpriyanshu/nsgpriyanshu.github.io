'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ArrowUp, MousePointer2, Move, Sparkles } from 'lucide-react'

const VoidScene = dynamic(() => import('@/features/void/components/void-scene'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-[#17191f] text-white">
      <div className="flex flex-col items-center gap-4">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-[#f4cba3]" />
        <span className="font-mono text-xs tracking-[0.3em] text-white/60">ENTERING THE VOID</span>
      </div>
    </div>
  ),
})

export default function VoidExperience() {
  const [isLocked, setIsLocked] = useState(false)
  const [hasEntered, setHasEntered] = useState(false)

  return (
    <main className="fixed inset-0 z-40 h-[100dvh] w-full overflow-hidden bg-[#17191f] text-white">
      <VoidScene
        isActive={hasEntered}
        onLock={() => setIsLocked(true)}
        onUnlock={() => setIsLocked(false)}
      />

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(13,15,22,0.42)_0%,transparent_24%,transparent_66%,rgba(13,15,22,0.42)_100%)]" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5 sm:p-8">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] tracking-[0.35em] text-[#f4cba3]/80 uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />A quiet place to wander
          </div>
          <h1 className="font-mono text-lg font-medium tracking-[0.22em] sm:text-2xl">THE VOID</h1>
          <p className="mt-1 text-[10px] tracking-[0.28em] text-white/55 uppercase">
            Seiran Valley <span className="mx-1 text-white/25">/</span> Japan
          </p>
        </div>

        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-4 py-2 text-xs text-white/75 backdrop-blur-md transition-colors hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Back to portfolio</span>
          <span className="sm:hidden">Exit</span>
        </Link>
      </header>

      {isLocked || hasEntered ? (
        <div
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
          aria-hidden="true"
        >
          <span className="h-1 w-1 rounded-full bg-white/80 shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
        </div>
      ) : (
        <div className="absolute inset-0 z-10 grid place-items-center px-5">
          <div className="max-w-md text-center">
            <p className="mb-3 text-[10px] tracking-[0.45em] text-[#f4cba3] uppercase">
              静寂の谷 <span className="mx-2 text-white/30">·</span> The quiet valley
            </p>
            <p className="mb-7 text-sm leading-6 text-white/70 sm:text-base">
              Follow the lanterns. Take your time.
            </p>
            <button
              id="void-enter"
              type="button"
              onClick={() => setHasEntered(true)}
              className="group inline-flex min-h-12 items-center gap-3 rounded-full border border-[#f4cba3]/45 bg-[#1a1b22]/50 px-6 text-xs tracking-[0.18em] text-white shadow-[0_0_40px_rgba(244,203,163,0.08)] backdrop-blur-md transition-all hover:border-[#f4cba3] hover:bg-[#f4cba3]/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4cba3]"
              aria-label="Enter the world and capture the mouse"
            >
              <MousePointer2
                className="h-4 w-4 text-[#f4cba3] transition-transform group-hover:scale-110"
                aria-hidden="true"
              />
              CLICK TO EXPLORE
            </button>
            <p className="mt-4 text-[10px] tracking-wide text-white/40">
              Best experienced with a keyboard and mouse
            </p>
          </div>
        </div>
      )}

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5 sm:p-8">
        <div className="flex items-center gap-3 text-[10px] tracking-wider text-white/55">
          <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/15 backdrop-blur">
            <Move className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-white/80">WASD</span>
            <span className="text-white/40">move</span>
          </span>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/15 backdrop-blur">
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-white/80">SHIFT</span>
            <span className="text-white/40">run</span>
          </span>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <span className="hidden items-center gap-2 sm:flex">
            <MousePointer2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-white/40">look around</span>
          </span>
        </div>
        <div className="hidden text-right font-mono text-[9px] tracking-[0.22em] text-white/35 uppercase sm:block">
          {isLocked
            ? 'ESC  /  RELEASE MOUSE'
            : hasEntered
              ? 'CLICK + DRAG  /  LOOK AROUND'
              : '01  /  A WALK IN THE VALLEY'}
        </div>
      </footer>

      {hasEntered && !isLocked && (
        <p className="pointer-events-none absolute right-5 bottom-20 z-10 text-right text-[10px] tracking-wide text-white/45 sm:right-8">
          Drag to look if mouse capture is unavailable
        </p>
      )}
    </main>
  )
}
