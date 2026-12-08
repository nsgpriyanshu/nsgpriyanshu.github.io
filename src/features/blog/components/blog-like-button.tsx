'use client'

import { useEffect, useMemo, useState } from 'react'
import { Heart } from '@hugeicons/core-free-icons'
import HugeIcon from '@/shared/components/ui/huge-icon'
import MagneticTag from '@/shared/components/ui/magnetic-tag'
import { createClient } from '@/shared/lib/supabase/client'
import { useAppHaptics } from '@/shared/hooks/use-app-haptics'
import { toast } from 'sonner'

interface LikeState {
  like_count: number
  liked_by_viewer: boolean
}

const VISITOR_TOKEN_KEY = 'portfolio:blog-likes:visitor:v1'

function getVisitorToken(): string {
  const existingToken = window.localStorage.getItem(VISITOR_TOKEN_KEY)
  if (
    existingToken &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existingToken)
  ) {
    return existingToken
  }

  const visitorToken = crypto.randomUUID()
  window.localStorage.setItem(VISITOR_TOKEN_KEY, visitorToken)
  return visitorToken
}

function parseLikeState(value: unknown): LikeState {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('The like service returned no post data.')
  }

  const state = value[0]
  if (
    typeof state !== 'object' ||
    state === null ||
    !('like_count' in state) ||
    !('liked_by_viewer' in state)
  ) {
    throw new Error('The like service returned invalid post data.')
  }

  const likeCount = Number(state.like_count)
  if (
    !Number.isSafeInteger(likeCount) ||
    likeCount < 0 ||
    typeof state.liked_by_viewer !== 'boolean'
  ) {
    throw new Error('The like service returned invalid post data.')
  }

  return { like_count: likeCount, liked_by_viewer: state.liked_by_viewer }
}

export default function BlogLikeButton({ slug }: { slug: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [likeCount, setLikeCount] = useState(0)
  const [isLiked, setIsLiked] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const { error: hapticError, success: hapticSuccess } = useAppHaptics()

  useEffect(() => {
    let active = true
    setIsReady(false)
    setLikeCount(0)
    setIsLiked(false)
    setLoadError(false)

    const loadLikeState = async () => {
      try {
        const visitorToken = getVisitorToken()
        const { data, error } = await supabase.rpc('get_blog_like_state', {
          post_slug: slug,
          visitor_token: visitorToken,
        })
        if (error) throw error

        const state = parseLikeState(data)
        if (active) {
          setLikeCount(state.like_count)
          setIsLiked(state.liked_by_viewer)
          setIsReady(true)
        }
      } catch (error) {
        console.error('Loading blog likes failed:', error)
        if (active) {
          setLoadError(true)
          toast.error('Likes could not be loaded. Please retry.')
        }
      }
    }

    void loadLikeState()
    return () => {
      active = false
    }
  }, [loadAttempt, slug, supabase])

  const toggleLike = async () => {
    if (loadError) {
      setLoadAttempt(attempt => attempt + 1)
      return
    }
    if (!isReady || isPending) return

    setIsPending(true)
    try {
      const visitorToken = getVisitorToken()
      const { data, error } = await supabase.rpc('toggle_blog_like', {
        post_slug: slug,
        visitor_token: visitorToken,
      })
      if (error) throw error

      const state = parseLikeState(data)
      setLikeCount(state.like_count)
      setIsLiked(state.liked_by_viewer)
      hapticSuccess()
    } catch (error) {
      console.error('Updating blog like failed:', error)
      hapticError()
      toast.error('Your like could not be saved. Please try again.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <MagneticTag
      label={String(likeCount)}
      ariaLabel={
        loadError
          ? 'Likes unavailable. Retry loading likes.'
          : `${isLiked ? 'Unlike' : 'Like'} this post. ${likeCount} likes.`
      }
      selected={isLiked}
      onClick={toggleLike}
      disabled={(!isReady && !loadError) || isPending}
      icon={
        <HugeIcon
          icon={Heart}
          className={`h-3.5 w-3.5 text-[#f10a0a] ${isLiked ? 'fill-current' : ''}`}
          aria-hidden="true"
        />
      }
    />
  )
}
