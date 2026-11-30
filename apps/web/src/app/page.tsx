import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { Wordmark } from '@storyboard/ui/components/wordmark'
import { cn } from '@storyboard/ui/cn'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Demo } from './demo'
import { EXAMPLES, EXAMPLE_STORYBOARDS } from './example'
import { SiteMenu } from './site-menu'

/** Phase 14, item 9.6 — the front page's one address, whatever query a link added. */
export const metadata: Metadata = { alternates: { canonical: '/' } }

/**
 * FR-1.1 — the marketing home, and the sixty-second target, drawn as
 * Inkwell's landing page (phase 16, item C.1; decision 0054).
 *
 * The hero is the product working: a real stuck passage from the seed
 * library beside the version that was accepted for it, and the links go to
 * the stories being described. Then how it works, what credit is, who it is
 * for and what it will not do, three stories anyone can read, and the way in.
 *
 * The prototype's section on languages waits for phase 15, which builds them:
 * this page does not offer what the product cannot yet do.
 */
export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3200'

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to the main content
      </a>

      <header className="relative z-10">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-x-3 px-4 py-4 sm:px-8 sm:py-5">
          <Link href="/" className="flex min-h-11 items-center no-underline">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-0.5">
            {/* Below 640 px these fold behind Menu; Start writing stays in the bar. */}
            <SiteMenu>
              <a href="#how" className={navLink}>
                How it works
              </a>
              <a href="#credit" className={navLink}>
                Credit
              </a>
              <a href={`${appUrl}/browse`} className={navLink}>
                Browse stories
              </a>
              <Button asChild variant="ghost" size="sm" className="px-3 text-[14px] sm:px-3.5">
                <a href={`${appUrl}/signin`}>Sign in</a>
              </Button>
            </SiteMenu>
            <Button asChild variant="primary" size="sm" className="ml-1 text-[14px]">
              <a href={`${appUrl}/signup`}>Start writing</a>
            </Button>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        {/* The hero: the promise, and the product doing it. */}
        <section className="pt-6 pb-20 sm:pt-10 sm:pb-24">
          <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
            <div>
              <Chip tone="marigold" className="h-7 px-3">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
                </svg>
                Every suggestion is written by a person
              </Chip>
              <h1 className="mt-5 font-display text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02] font-semibold tracking-[-0.015em] text-balance text-ink">
                Stuck on chapter four? <span className="text-cobalt">Ask a writer.</span>
              </h1>
              <p className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-ink-soft sm:text-[19px]">
                Mark the passage you cannot get past. Other writers send their version of exactly
                that spot. You keep the one that fits, and their name stays on it for good.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="primary" size="lg">
                  <a href={`${appUrl}/signup`}>
                    Start writing
                    <Arrow />
                  </a>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <a href={`${appUrl}/s/${EXAMPLE_STORYBOARDS[2].slug}`}>Read a story first</a>
                </Button>
              </div>
              <ul className="mt-9 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-[14px] text-ink-soft">
                <Promise dot="bg-leaf">Credit that never comes off</Promise>
                <Promise dot="bg-marigold">No AI, anywhere</Promise>
                <Promise dot="bg-cobalt">Open source</Promise>
              </ul>
            </div>
            <Demo examples={EXAMPLES} />
          </div>
        </section>

        {/* How it works. */}
        <section id="how" className="border-y border-rule bg-card py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <Eyebrow>How it works</Eyebrow>
            <h2 className={cn(sectionTitle, 'max-w-[44rem]')}>
              Four steps, and you can stop after any of them
            </h2>
            <ol className="mt-11 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
              <Step
                n="01"
                tone="bg-cobalt-wash text-cobalt-ink"
                icon={<path d="M12 4v11M7 9l5-5 5 5M5 20h14" />}
                title="Bring the manuscript"
              >
                Write it here, or bring a Word, Markdown or Fountain file. Where the chapters are is
                proposed for you, and shown to you, before a word is saved.
              </Step>
              <Step
                n="02"
                tone="bg-marigold-wash text-marigold-ink"
                icon={<path d="M5 21V4h11l-2 4 2 4H5" />}
                title="Mark what is stuck"
              >
                Rewrite this, write what comes next, or help me think. Say what is wrong and what
                must hold, so nobody has to read the whole book to help.
              </Step>
              <Step
                n="03"
                tone="bg-plum-wash text-plum-ink"
                icon={<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />}
                title="Read what comes back"
              >
                Each version sits beside yours, every change marked. Take one, or none: passing
                needs no explanation.
              </Step>
              <Step
                n="04"
                tone="bg-leaf-wash text-leaf-ink"
                icon={<path d="m5 12 5 5L20 7" />}
                title="Accept, and it is yours"
              >
                It goes into your main draft as a new version, and nothing is overwritten. The
                writer is credited, in the story and in every export.
              </Step>
            </ol>
          </div>
        </section>

        {/* About credit, on the ink frame. */}
        <section id="credit" data-surface="ink" className="bg-ink py-20 text-white sm:py-24">
          <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14">
            <div>
              <Eyebrow onInk>About credit</Eyebrow>
              <h2 className={cn(sectionTitle, 'text-white')}>
                Credit is permanent, and it travels
              </h2>
              <p className="mt-5 text-[18px] leading-relaxed text-frame-soft">
                A name on an accepted passage stays on the story, on the writer&rsquo;s profile, in
                every export and in every spin-off. If the words are later rewritten, the credit is
                kept: the writing changed, the fact that they helped did not. Only the contributor
                can take their own name off.
              </p>
            </div>
            <figure className="m-0 rounded-[18px] bg-paper p-7 text-ink shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] sm:p-8">
              {/* The front matter as every export prints it (`@storyboard/export`'s
                  `frontMatterLines`, the app's `CREDIT_ROLES`), with names made
                  up for the example and said to be. */}
              <figcaption className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
                The front matter of an export, with made-up names
              </figcaption>
              <div className="mt-4 font-manuscript text-[17px] leading-relaxed">
                <p className="text-[21px] leading-snug font-medium">The Ship Never Lands</p>
                <p className="text-ink-soft">by Ruth Calder</p>
                <p className="mt-4 font-medium">With contributions from</p>
                <p className="text-ink-soft">Margaret Okonjo — wrote a passage</p>
                <p className="text-ink-soft">Tomás Reyes — wrote a passage</p>
                <p className="text-ink-soft">Ade Bello — an idea that helped</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Chip tone="leaf">2 passages accepted</Chip>
                <Chip tone="marigold">1 idea that helped</Chip>
              </div>
            </figure>
          </div>
        </section>

        {/* Who it is for, and what it will not do. */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-5 lg:grid-cols-3">
              <Panel eyebrow="Who it is for" title="Writers who are stuck">
                You know the scene is wrong and you cannot see past it. Ask about one passage, not
                the whole book, and nobody has to read three hundred pages to be useful.
              </Panel>
              <Panel
                eyebrow="And who it needs"
                eyebrowTone="text-cobalt-ink"
                title="Writers who like to help"
              >
                Ten minutes on a stuck passage is real writing, with your name on it if it is kept.
                Your profile fills with the days you wrote something for someone.
              </Panel>
              <Panel eyebrow="The honest part" title="What we will not do" warm>
                <ul className="mt-0 list-disc space-y-1.5 pl-5">
                  <li>No AI, anywhere: not for writing, summaries or moderation.</li>
                  <li>No private messages. Everything is said in the open.</li>
                  <li>We cannot stop someone copying what is public.</li>
                </ul>
              </Panel>
            </div>

            <div className="mt-20 flex flex-wrap items-end justify-between gap-4 sm:mt-24">
              <div>
                <Eyebrow>Read one without signing up</Eyebrow>
                <h2 className={cn(sectionTitle, 'text-[clamp(1.9rem,3.6vw,2.5rem)]')}>
                  Example stories, open to anyone
                </h2>
              </div>
              <Button asChild variant="secondary">
                <a href={`${appUrl}/browse`}>See everything that is open</a>
              </Button>
            </div>
            <ul className="mt-8 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
              {EXAMPLE_STORYBOARDS.map((story) => (
                <li key={story.slug}>
                  <a
                    href={`${appUrl}/s/${story.slug}`}
                    className="group flex h-full gap-4 rounded-card border border-rule bg-card p-4 text-ink no-underline shadow-card transition-[transform,box-shadow] duration-200 hover:text-ink hover:shadow-lift motion-safe:hover:-translate-y-1"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'relative flex h-36 w-[104px] shrink-0 flex-col justify-between overflow-hidden rounded-[10px] p-3 text-white',
                        story.cover,
                      )}
                    >
                      <span className="block h-0.5 w-7 bg-white/70" />
                      <span className="relative z-10 font-display text-[15px] leading-[1.15] font-semibold [overflow-wrap:anywhere] hyphens-auto">
                        {story.title}
                      </span>
                      <span className="absolute -right-2 -bottom-9 font-display text-[120px] leading-none font-bold opacity-[0.16]">
                        {story.initial}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <Chip tone="marigold" size="sm">
                        Example
                      </Chip>
                      <span className="mt-2.5 block font-display text-[21px] leading-tight font-semibold">
                        {story.title}
                      </span>
                      <span className="mt-1 block text-[13.5px] text-ink-faint">
                        {story.source}
                      </span>
                      <span className="mt-2.5 line-clamp-3 text-[14px] leading-relaxed text-ink-soft">
                        {story.blurb}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* The way in. */}
        <section className="pb-20 sm:pb-24">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div
              data-surface="ink"
              className="relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[28px] bg-cobalt px-7 py-14 text-white sm:px-12 sm:py-16"
            >
              <span
                aria-hidden
                className="absolute -top-16 right-10 font-display text-[300px] leading-none font-bold opacity-[0.08]"
              >
                ¶
              </span>
              <div className="relative">
                <h2 className={cn(sectionTitle, 'mt-0 text-white')}>
                  Bring the chapter you are stuck on
                </h2>
                <p className="mt-3.5 text-[18px] text-white/85">
                  Your writing stays yours, and so does every version of it.
                </p>
              </div>
              <Button asChild variant="marigold" size="lg" className="relative">
                <a href={`${appUrl}/signup`}>Create an account</a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer data-surface="ink" className="bg-ink text-frame-faint">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-5 py-10 text-[14px] sm:px-8">
          <span className="font-display text-[18px] font-semibold text-white">Draftboard</span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {[
              ['/rules', 'Rules'],
              ['/privacy', 'Privacy'],
              ['/terms', 'Terms'],
              ['/contact', 'Contact'],
            ].map(([path, label]) => (
              <a
                key={path}
                href={`${appUrl}${path}`}
                className="text-frame-ink no-underline hover:text-white"
              >
                {label}
              </a>
            ))}
            <a
              href="https://github.com/Ch-Vignesh/storyboard"
              className="text-frame-ink no-underline hover:text-white"
            >
              Source code
            </a>
          </nav>
        </div>
      </footer>
    </>
  )
}

const navLink =
  'inline-flex min-h-10 items-center rounded-[9px] px-3 text-[15px] font-medium text-ink-soft no-underline hover:bg-mist hover:text-ink'

const sectionTitle =
  'mt-3 font-display text-[clamp(2rem,4.2vw,2.9rem)] leading-[1.1] font-semibold tracking-[-0.015em] text-balance text-ink'

function Eyebrow({ children, onInk = false }: { children: React.ReactNode; onInk?: boolean }) {
  return (
    <p
      className={cn(
        'text-[12px] font-bold tracking-[0.14em] uppercase',
        onInk ? 'text-marigold' : 'text-marigold-ink',
      )}
    >
      {children}
    </p>
  )
}

function Promise({ dot, children }: { dot: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={cn('size-2 rounded-full', dot)} />
      {children}
    </li>
  )
}

function Step({
  n,
  tone,
  icon,
  title,
  children,
}: {
  n: string
  tone: string
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <li className="rounded-card border border-rule bg-card p-6 shadow-card">
      <span className={cn('flex size-12 items-center justify-center rounded-[14px]', tone)}>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
        >
          {icon}
        </svg>
      </span>
      <p aria-hidden className="mt-5 font-display text-[15px] text-ink-faint">
        {n}
      </p>
      <h3 className="mt-1 text-[19px] font-bold text-ink">{title}</h3>
      <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">{children}</p>
    </li>
  )
}

function Panel({
  eyebrow,
  eyebrowTone,
  title,
  warm = false,
  children,
}: {
  eyebrow: string
  eyebrowTone?: string
  title: string
  warm?: boolean
  children: React.ReactNode
}) {
  return (
    <section
      className={cn(
        'rounded-card border p-7 shadow-card sm:p-8',
        warm ? 'border-marigold-edge bg-marigold-tint' : 'border-rule bg-card',
      )}
    >
      <p
        className={cn(
          'text-[12px] font-bold tracking-[0.14em] uppercase',
          eyebrowTone ?? 'text-marigold-ink',
        )}
      >
        {eyebrow}
      </p>
      <h3 className="mt-2.5 font-display text-[28px] leading-tight font-semibold text-ink">
        {title}
      </h3>
      <div className="mt-3 text-[16px] leading-relaxed text-ink-soft">{children}</div>
    </section>
  )
}

function Arrow() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[18px]"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
