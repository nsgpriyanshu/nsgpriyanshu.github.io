'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useSoundContext } from '@/shared/components/providers/sound-context'
import useSound from 'use-sound'

export default function StatusBeacon() {
  const { isSoundOn } = useSoundContext()
  const reduce = useReducedMotion()
  const [playClick] = useSound('/sounds/click_one.wav', { volume: 0.5 })
  const [isHovered, setIsHovered] = useState(false)

  const handleClick = () => {
    if (isSoundOn) playClick()
  }

  return (
    <motion.div
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={reduce ? {} : { scale: 1.04, y: -1 }}
      whileTap={reduce ? {} : { scale: 0.96 }}
      className="group relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-300/60 bg-neutral-100/60 px-2 py-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_2px_4px_rgba(0,0,0,0.04)] backdrop-blur-md transition-all duration-300 dark:border-neutral-700/60 dark:bg-neutral-900/40 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_4px_10px_rgba(0,0,0,0.3)]"
      title="Active timezone: IST (UTC+5:30)"
      role="status"
      aria-label="Status: Based in India, IST (UTC+5:30), Available for collaboration"
    >
      {/* 3D Glass Orb / Ambient Breathing Beacon */}
      <div className="relative flex h-2.5 w-2.5 items-center justify-center">
        {/* Ambient Breathing Aura / Glow */}
        <motion.span
          className="absolute inset-0 rounded-full bg-amber-500/40 blur-[3px] dark:bg-amber-400/40"
          animate={
            reduce
              ? {}
              : {
                  scale: [1, 1.4, 1],
                  opacity: [0.35, 0.8, 0.35],
                }
          }
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* 3D Sphere Base Body with Radial Gradient & Depth */}
        <motion.span
          className="relative h-2 w-2 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.4)]"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #ffffff 0%, #fde68a 25%, #f59e0b 60%, #b45309 100%)',
          }}
          animate={
            reduce
              ? {}
              : {
                  filter: [
                    'brightness(1) drop-shadow(0 0 1px rgba(245, 158, 11, 0.6))',
                    'brightness(1.25) drop-shadow(0 0 3px rgba(255, 255, 255, 0.8))',
                    'brightness(1) drop-shadow(0 0 1px rgba(245, 158, 11, 0.6))',
                  ],
                }
          }
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {/* Specular Micro-Glare (3D Reflection) */}
          <span className="absolute top-[1px] left-[1px] h-[3px] w-[3px] rounded-full bg-white/90 blur-[0.3px]" />
        </motion.span>
      </div>

      {/* Subtle Precision Label */}
      <span className="text-[10px] font-medium tracking-wider text-neutral-600 uppercase transition-colors group-hover:text-neutral-900 dark:text-neutral-400 dark:group-hover:text-neutral-200">
        IST
      </span>

      {/* Hover Micro-Tooltip Pill */}
      {isHovered && (
        <motion.div
          initial={{ opacity: 0, y: 4, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 2, scale: 0.95 }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none absolute top-full left-0 z-50 mt-1.5 rounded-md border border-neutral-200/80 bg-white/90 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-neutral-800 shadow-lg backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-neutral-200"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle" />
          UTC+5:30 · Open to collaborate
        </motion.div>
      )}
    </motion.div>
  )
}
