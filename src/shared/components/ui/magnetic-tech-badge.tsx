'use client'

import React, { useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useReducedMotion, AnimatePresence } from 'framer-motion'
import { useSoundContext } from '@/shared/components/providers/sound-context'
import { useAppHaptics } from '@/shared/hooks/use-app-haptics'
import useSound from 'use-sound'

interface MagneticTechBadgeProps {
  icon: React.ComponentType<{ className?: string }>
  name: string
}

export default function MagneticTechBadge({ icon: Icon, name }: MagneticTechBadgeProps) {
  const badgeRef = useRef<HTMLDivElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 })
  const reduce = useReducedMotion()

  const { isSoundOn } = useSoundContext()
  const { tap } = useAppHaptics()
  const [playClick] = useSound('/sounds/click_one.wav', { volume: 0.35 })

  // Motion values for smooth magnetic pull & 3D tilt
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  // Spring physics for authentic physical weight & dampening
  const springConfig = { damping: 18, stiffness: 220, mass: 0.6 }
  const x = useSpring(mouseX, springConfig)
  const y = useSpring(mouseY, springConfig)
  const rotateX = useSpring(useMotionValue(0), springConfig)
  const rotateY = useSpring(useMotionValue(0), springConfig)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduce || !badgeRef.current) return

    const rect = badgeRef.current.getBoundingClientRect()
    const relX = e.clientX - rect.left - rect.width / 2
    const relY = e.clientY - rect.top - rect.height / 2

    // Magnetic pull distance (max ~6px)
    mouseX.set(relX * 0.22)
    mouseY.set(relY * 0.22)

    // 3D tilt angles (max ~18 deg)
    rotateX.set(-relY * 0.45)
    rotateY.set(relX * 0.45)

    // Specular highlight coordinate percentage (0-100%)
    setGlarePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      opacity: 0.5,
    })
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
    tap()
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    mouseX.set(0)
    mouseY.set(0)
    rotateX.set(0)
    rotateY.set(0)
    setGlarePos(prev => ({ ...prev, opacity: 0 }))
  }

  const handleClick = () => {
    tap()
    if (isSoundOn) playClick()
  }

  return (
    <div className="relative inline-block" style={{ perspective: 600 }}>
      <motion.div
        ref={badgeRef}
        tabIndex={0}
        role="button"
        aria-label={`${name} skill token`}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          reduce
            ? {}
            : {
                x,
                y,
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        whileHover={reduce ? {} : { scale: 1.12, z: 20 }}
        whileTap={reduce ? {} : { scale: 0.94 }}
        className="group focus-visible:ring-primary relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-neutral-200/90 bg-neutral-50/80 p-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.05),inset_0_1px_1px_rgba(255,255,255,1)] backdrop-blur-md transition-shadow duration-300 focus:outline-none focus-visible:ring-2 md:h-12 md:w-12 md:rounded-2xl dark:border-neutral-800/90 dark:bg-neutral-900/60 dark:shadow-[0_6px_16px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.12)]"
      >
        {/* Dynamic Specular 3D Reflection Layer */}
        <div
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-200 md:rounded-2xl"
          style={{
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.3) 0%, transparent 60%)`,
            opacity: glarePos.opacity,
          }}
        />

        {/* 3D Chamfered Edge Accent */}
        <div className="pointer-events-none absolute inset-0 rounded-xl border-t border-white/60 md:rounded-2xl dark:border-white/10" />

        {/* Icon with 3D Depth */}
        <div
          className="group-hover:text-primary relative z-10 flex items-center justify-center text-neutral-600 transition-colors duration-200 dark:text-neutral-400"
          style={reduce ? {} : { transform: 'translateZ(10px)' }}
        >
          <Icon className="h-5 w-5 transition-transform duration-200 group-hover:scale-110 md:h-6 md:w-6" />
        </div>
      </motion.div>

      {/* Floating Micro-Tooltip */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.9 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-md border border-neutral-200/90 bg-white/95 px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap text-neutral-800 shadow-md backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 dark:text-neutral-200"
          >
            {name}
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-white/95 dark:border-t-neutral-950/95" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
