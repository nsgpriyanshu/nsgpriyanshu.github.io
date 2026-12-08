import ContactForm from '@/components/contact/contact-form'
import AnimationContainer from '@/components/global/animation-container'

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default function ContactPage() {
  return (
    <section
      className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6"
      aria-labelledby="contact-title"
    >
      <AnimationContainer animation="fadeUp" delay={0.1}>
        <div className="border-border bg-background/60 rounded-2xl border p-6 shadow-xl backdrop-blur-md sm:p-8">
          <header className="mb-8 space-y-2">
            <h1 id="contact-title" className="text-3xl font-bold">
              Get in touch
            </h1>
            <p className="text-muted-foreground">
              Send me a message and I’ll get back to you through the contact details you provide.
            </p>
          </header>
          <ContactForm />
        </div>
      </AnimationContainer>
    </section>
  )
}
