import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * Buttons name their consequence ("Accept into the main draft"), never a
 * generic verb. Inkwell (decision 0054): 44 px tall (36 small), an 11 px
 * radius, and one primary per view.
 *
 * - `primary` is cobalt, for the one thing the view is for;
 * - `secondary` is a white button with a border, for everything beside it;
 * - `ghost` has no ground until pointed at: "Not now", "Back";
 * - `marigold` asks for help, and `marigold-soft` is its quieter form beside a
 *   primary;
 * - `leaf` accepts a suggestion, and nothing else;
 * - `danger` deletes, and fills only when pointed at;
 * - `inverse` and `on-ink` stand on a coloured band (a story's header, the
 *   ink frame) where the others would disappear.
 *
 * A button lifts a pixel when pointed at, unless the person asked for less
 * motion. `busy` keeps its size, shows that it is working, and refuses a
 * second press.
 */
const buttonVariants = cva(
  [
    // `no-underline`: a link drawn as a button, in a list item or a paragraph,
    // took the underline that links in running text carry (globals.css).
    'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap no-underline',
    'rounded-control border border-transparent leading-none font-semibold',
    'transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out',
    'disabled:pointer-events-none disabled:opacity-45 aria-busy:pointer-events-none',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-cobalt text-white shadow-press hover:bg-cobalt-deep hover:text-white hover:shadow-press-deep motion-safe:hover:-translate-y-px',
        secondary:
          'border-rule-strong bg-card text-ink shadow-[0_1px_2px_rgb(22_26_51/0.05)] hover:border-ink-faint/50 hover:text-ink hover:shadow-[0_6px_14px_-8px_rgb(22_26_51/0.3)] motion-safe:hover:-translate-y-px',
        ghost: 'text-ink-soft hover:bg-mist hover:text-ink',
        marigold:
          'bg-marigold text-ink shadow-[0_8px_18px_-10px_rgb(194_120_10/0.8)] hover:bg-marigold-deep hover:text-ink hover:shadow-[0_12px_22px_-10px_rgb(194_120_10/0.9)] motion-safe:hover:-translate-y-px',
        'marigold-soft':
          'border-marigold-edge bg-marigold-tint text-marigold-ink hover:bg-marigold-wash hover:text-marigold-ink',
        leaf: 'bg-leaf text-white shadow-[0_10px_20px_-10px_rgb(19_138_94/0.85)] hover:bg-leaf-deep hover:text-white hover:shadow-[0_14px_24px_-10px_rgb(19_138_94/0.95)] motion-safe:hover:-translate-y-px',
        danger:
          'border-vermilion-edge bg-card text-vermilion-ink hover:border-vermilion-deep hover:bg-vermilion-deep hover:text-white',
        inverse: 'bg-white text-ink hover:bg-white/90 hover:text-ink',
        'on-ink': 'bg-white/12 text-white hover:bg-white/20 hover:text-white',
        // On a story's cover colour: darkened, never lightened, so the white on
        // it keeps the 4.5:1 it has on every cover (as the `on-cover` chip).
        'on-cover': 'bg-black/20 text-white hover:bg-black/30 hover:text-white',
        link: 'h-auto min-h-0 rounded-none border-0 bg-transparent px-0 text-cobalt underline-offset-4 hover:text-cobalt-deep hover:underline',
      },
      size: {
        sm: 'min-h-9 rounded-[9px] px-3.5 text-[13px]',
        md: 'min-h-11 px-[18px] text-[14px]',
        lg: 'min-h-12 rounded-field px-5 text-[15px]',
        icon: 'size-10 rounded-[10px] p-0',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'min-h-0 px-0' }],
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
    },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render the styles onto the child element instead of a <button>, e.g. a Link. */
    asChild?: boolean
    /** Working on it: a spinner over the label, and no second press. */
    busy?: boolean
  }

function Button({
  className,
  variant,
  size,
  asChild = false,
  busy = false,
  type,
  children,
  disabled,
  onClick,
  ...props
}: ButtonProps) {
  if (asChild) {
    return (
      <Slot
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        onClick={onClick}
        {...props}
      >
        {children}
      </Slot>
    )
  }
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      // A button inside a form submits by default; make that a deliberate choice.
      type={type ?? 'button'}
      disabled={disabled}
      aria-busy={busy || undefined}
      // While busy a press does nothing, keyboard included, and focus stays
      // where it is (a disabled button would drop it).
      onClick={busy ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      {busy ? (
        <>
          {/* Transparent, not hidden: the label keeps the button its size
              and, read aloud, its name. */}
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
          <Spinner className="absolute inset-0 m-auto" />
        </>
      ) : (
        children
      )}
    </button>
  )
}

/** A small turning ring, for a button or a line that is waiting. */
function Spinner({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={cn('size-4 motion-safe:animate-spin', className)}
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export { Button, buttonVariants, Spinner, type ButtonProps }
