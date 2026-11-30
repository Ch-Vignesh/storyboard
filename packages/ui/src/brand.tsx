/**
 * The mark, and the colours it is drawn in, for the places the stylesheet does
 * not reach: an icon or a link preview drawn by `next/og` on the server, and a
 * web app manifest (phase 14, items 9.6 and 9.7). Both apps draw from here, so
 * a tab, a home screen and a shared link all show the same mark.
 *
 * The mark is Inkwell's (decision 0054): a pencil, mid-stroke, in a rounded
 * square of ink. On the ink frame itself the square turns marigold and the
 * pencil ink, so the mark never disappears into the ground it stands on.
 */

/**
 * The palette of `styles/globals.css`, as values: `next/og` and a manifest take
 * a colour, not a CSS variable. `brand.test.ts` holds each one to the theme.
 */
export const PALETTE = {
  ink: '#161a33',
  inkSoft: '#4a5072',
  inkFaint: '#5e6488',
  desk: '#f3f4f8',
  paper: '#fffefb',
  rule: '#e3e5ee',
  cobalt: '#2a4bd7',
  marigold: '#f2a22c',
  frameSoft: '#c9cce0',
} as const

/**
 * The mark's drawing. The square is 32 units with a 9-unit corner; the pencil
 * is drawn in its own 24-unit box, `PENCIL_TRANSFORM` puts it in the middle.
 * The static `icon.svg` of each app carries these same values (the
 * application's icon test checks its own), and `Mark` draws them for the
 * generated icons.
 */
export const MARK = {
  viewBox: '0 0 32 32',
  radius: 9,
  /** The pencil's body, from the point to the end. */
  pencil: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z',
  /** The line where the wood meets the ferrule. */
  ferrule: 'M13.5 6.5l4 4',
} as const

export const PENCIL_TRANSFORM = 'translate(7 7.5) scale(0.75)'

/** The apple-touch-icon's side: what iOS asks for, and scales down from. */
export const APPLE_ICON_SIZE = 180

/** A link preview's picture, at the proportions the large cards use. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const

/**
 * The mark at `size` pixels a side. Paths only: no type to load. `onInk` draws
 * the frame's version, a marigold square with an ink pencil. `square={false}`
 * leaves the corners square, for iOS, which rounds a home-screen icon itself.
 */
export function Mark({
  size,
  onInk = false,
  square = false,
}: {
  size: number
  onInk?: boolean
  square?: boolean
}) {
  const ground = onInk ? PALETTE.marigold : PALETTE.ink
  const stroke = onInk ? PALETTE.ink : PALETTE.marigold
  return (
    <svg width={size} height={size} viewBox={MARK.viewBox} xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx={square ? 0 : MARK.radius} fill={ground} />
      <g
        transform={PENCIL_TRANSFORM}
        fill="none"
        stroke={stroke}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={MARK.pencil} />
        <path d={MARK.ferrule} />
      </g>
    </svg>
  )
}

/**
 * The default link preview: the ink frame, a marigold mark, the name and what
 * it is for, with a large pilcrow set back in the corner as the prototype's
 * hero bands have. Laid out for `next/og`, which reads flexbox and inline
 * styles and nothing else, and written in its built-in face: the product's
 * own faces ship as WOFF2, which it cannot read.
 */
export function ShareCard({ line }: { line: string }) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        paddingLeft: 120,
        paddingRight: 120,
        backgroundColor: PALETTE.ink,
      }}
    >
      <div
        style={{
          position: 'absolute',
          right: 60,
          top: -150,
          display: 'flex',
          fontSize: 640,
          lineHeight: 1,
          color: PALETTE.marigold,
          opacity: 0.08,
        }}
      >
        ¶
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Mark size={120} onInk />
        <div
          style={{
            display: 'flex',
            marginLeft: 40,
            fontSize: 84,
            color: '#ffffff',
            letterSpacing: '-0.02em',
          }}
        >
          Draftboard
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: 52,
          maxWidth: 900,
          fontSize: 44,
          lineHeight: 1.3,
          color: PALETTE.frameSoft,
        }}
      >
        {line}
      </div>
    </div>
  )
}
