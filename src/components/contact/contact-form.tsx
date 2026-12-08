'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Call02Icon,
  Image01Icon,
  Loading03Icon,
  Mail01Icon,
  Message01Icon,
  SendIcon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import HugeIcon from '@/components/ui/huge-icon'

const MAX_IMAGE_SIZE = 4 * 1024 * 1024

export default function ContactForm() {
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const form = event.currentTarget
    const formData = new FormData(form)
    const email = String(formData.get('email') ?? '').trim()
    const file = formData.get('image')

    if (!email) {
      setNotice({ text: 'Please enter your email address.', error: true })
      return
    }
    if (file instanceof File && file.size > MAX_IMAGE_SIZE) {
      setNotice({ text: 'Images must be 4MB or smaller.', error: true })
      return
    }

    setPending(true)
    setNotice(null)
    try {
      const response = await fetch('/api/contact', { method: 'POST', body: formData })
      const result: { ok?: boolean; error?: string } = await response.json()
      if (!response.ok) throw new Error(result.error || 'Your message could not be sent.')

      form.reset()
      setNotice({ text: 'Your message was sent. Thanks for reaching out!', error: false })
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : 'Your message could not be sent.',
        error: true,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" aria-describedby="contact-form-notice">
      <div className="space-y-2">
        <label htmlFor="contact-name" className="inline-flex items-center gap-2 text-sm font-medium">
          <HugeIcon icon={UserIcon} aria-hidden="true" />
          Name
        </label>
        <Input id="contact-name" name="name" autoComplete="name" maxLength={100} required />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="contact-email"
            className="inline-flex items-center gap-2 text-sm font-medium"
          >
            <HugeIcon icon={Mail01Icon} aria-hidden="true" />
            Email
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </div>
        <div className="space-y-2">
          <label
            htmlFor="contact-phone"
            className="inline-flex items-center gap-2 text-sm font-medium"
          >
            <HugeIcon icon={Call02Icon} aria-hidden="true" />
            Phone (optional)
          </label>
          <Input
            id="contact-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={40}
          />
        </div>
      </div>
      <p className="text-muted-foreground -mt-3 text-xs">
        Phone is optional; your email is required so I can reply.
      </p>

      <div className="space-y-2">
        <label
          htmlFor="contact-message"
          className="inline-flex items-center gap-2 text-sm font-medium"
        >
          <HugeIcon icon={Message01Icon} aria-hidden="true" />
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          maxLength={1800}
          rows={6}
          className="border-input bg-background/40 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 w-full resize-y rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="contact-image"
          className="inline-flex items-center gap-2 text-sm font-medium"
        >
          <HugeIcon icon={Image01Icon} aria-hidden="true" />
          Image (optional)
        </label>
        <Input
          id="contact-image"
          name="image"
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          aria-describedby="contact-image-help"
        />
        <p id="contact-image-help" className="text-muted-foreground text-xs">
          PNG, JPEG, GIF, or WebP, up to 4MB.
        </p>
      </div>

      <div className="absolute -left-[10000px]" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? (
          <>
            <HugeIcon icon={Loading03Icon} className="size-4 animate-spin" aria-hidden="true" />
            Sending...
          </>
        ) : (
          <>
            <HugeIcon icon={SendIcon} aria-hidden="true" />
            Send message
          </>
        )}
      </Button>

      <p
        id="contact-form-notice"
        role="status"
        aria-live="polite"
        className={notice?.error ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}
      >
        {notice?.text}
      </p>
    </form>
  )
}
