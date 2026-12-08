const MAX_IMAGE_SIZE = 4 * 1024 * 1024
const MAX_MESSAGE_LENGTH = 1800
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
}

function asText(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : ''
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > MAX_IMAGE_SIZE + 32_000) {
    return Response.json({ error: 'The image must be 4MB or smaller.' }, { status: 413 })
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return Response.json({ error: 'Could not read the contact form.' }, { status: 400 })
  }

  // Quietly accept automated honeypot submissions without sending a Discord ping.
  if (asText(form.get('website'))) return Response.json({ ok: true })

  const name = asText(form.get('name'))
  const email = asText(form.get('email'))
  const phone = asText(form.get('phone'))
  const message = asText(form.get('message'))
  const imageEntry = form.get('image')
  const image = imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null

  if (!name || name.length > 100) {
    return Response.json({ error: 'Enter your name (up to 100 characters).' }, { status: 400 })
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  if (phone.length > 40) {
    return Response.json({ error: 'Enter a phone number under 40 characters.' }, { status: 400 })
  }
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return Response.json(
      { error: `Enter a message (up to ${MAX_MESSAGE_LENGTH} characters).` },
      { status: 400 },
    )
  }
  if (image && (!IMAGE_TYPES[image.type] || image.size > MAX_IMAGE_SIZE)) {
    return Response.json(
      { error: 'Attach a PNG, JPEG, GIF, or WebP image up to 4MB.' },
      { status: 400 },
    )
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL
  const discordUserId = process.env.DISCORD_USER_ID
  if (!webhookUrl || !discordUserId) {
    console.error('Contact form is missing Discord server configuration.')
    return Response.json({ error: 'The contact form is not configured yet.' }, { status: 503 })
  }

  let parsedWebhook: URL
  try {
    parsedWebhook = new URL(webhookUrl)
  } catch {
    return Response.json(
      { error: 'The contact form is not configured correctly.' },
      { status: 503 },
    )
  }
  if (
    parsedWebhook.protocol !== 'https:' ||
    parsedWebhook.hostname !== 'discord.com' ||
    !parsedWebhook.pathname.startsWith('/api/webhooks/') ||
    !/^\d{17,20}$/.test(discordUserId)
  ) {
    return Response.json(
      { error: 'The contact form is not configured correctly.' },
      { status: 503 },
    )
  }

  const embed: Record<string, unknown> = {
    title: 'New portfolio contact message',
    color: 0xf10a0a,
    description: message,
    fields: [
      { name: 'Name', value: name, inline: true },
      { name: 'Email', value: email || 'Not provided', inline: true },
      { name: 'Phone', value: phone || 'Not provided', inline: true },
    ],
    timestamp: new Date().toISOString(),
  }

  const payload: Record<string, unknown> = {
    content: `<@${discordUserId}> You received a new message through your portfolio.`,
    allowed_mentions: { parse: [], users: [discordUserId] },
    embeds: [embed],
  }

  const body = new FormData()
  if (image) {
    const filename = `contact-image.${IMAGE_TYPES[image.type]}`
    embed.image = { url: `attachment://${filename}` }
    payload.embeds = [embed]
    payload.attachments = [{ id: 0, filename }]
    body.append('files[0]', image, filename)
  }
  body.append('payload_json', JSON.stringify(payload))

  try {
    const discordResponse = await fetch(parsedWebhook, {
      method: 'POST',
      body,
      cache: 'no-store',
    })
    if (!discordResponse.ok) {
      console.error('Discord rejected a contact form submission:', discordResponse.status)
      return Response.json(
        { error: 'Your message could not be sent. Please try again later.' },
        { status: 502 },
      )
    }
  } catch (error) {
    console.error('Sending the contact message to Discord failed:', error)
    return Response.json(
      { error: 'Your message could not be sent. Please try again later.' },
      { status: 502 },
    )
  }

  return Response.json({ ok: true })
}
