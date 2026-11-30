import { currentSession, redirectIfSessionEnded } from '@/auth/require-session'

/**
 * The application's pages. A session the server has refused goes to sign in
 * again; the browser's own session check clears the cookie on the next page.
 *
 * The chrome is chosen below this (phase 16, item B.4, decision 0054): the
 * member frame for Home, the inbox, Browse and settings (`(framed)`), a
 * header of their own for the focused tasks of starting a story or bringing
 * one in (`(start)`), and the admin panel's own. The skip link lives in the
 * root layout, and every page brings its own `<main id="main" tabIndex={-1}>`.
 */
export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await redirectIfSessionEnded(await currentSession())
  return children
}
