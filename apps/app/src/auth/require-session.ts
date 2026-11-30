import 'server-only'

import type { Session } from 'next-auth'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { SESSION_COOKIE } from './config'
import { auth } from './index'

/**
 * The session, read once per request however many layouts and pages ask for
 * it (phase 16, item B.4). Each `auth()` runs the session callback, which
 * reads the account from the database (decision 0036), and the frame, its
 * layout and the page all want to know who is looking.
 */
export const currentSession = cache(async (): Promise<Session | null> => auth())

/**
 * A session cookie the server has refused: one that signed in before a
 * password reset (decision 0036). The proxy lets it through, because it never
 * reads the database; this is the first place that can tell, so the person is
 * sent to sign in again instead of being shown the app for nobody. Only our
 * own cookie counts: another application's on the same host says nothing
 * about a session here.
 */
export async function redirectIfSessionEnded(session: Session | null): Promise<void> {
  if (session) return
  const cookieStore = await cookies()
  if (cookieStore.getAll().some((cookie) => cookie.name.includes(SESSION_COOKIE))) {
    redirect('/signin?ended=1')
  }
}

/**
 * For a page that needs an account, before it prefetches anything. A layout's
 * redirect does not stop its page rendering alongside it, so a page that
 * prefetched first sent an ended session's queries to the server, which
 * refused them and logged each as an error (seen in flow 11, 2026-10-16).
 */
export async function requireSession(): Promise<Session> {
  const session = await currentSession()
  if (session) return session
  await redirectIfSessionEnded(session)
  redirect('/signin')
}
