'use client'

import { Button } from '@storyboard/ui/components/button'
import { signOut } from 'next-auth/react'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Icon } from '@/components/icons'

/**
 * Phase 16, item C.16 — the Settings board's Sign out, which asks first: on
 * the page where people change things, a press meant for something beside it
 * should not end the session. The sidebar's Sign out is the quick one.
 */
export function SignOutAsked() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icon name="sign-out" />
        Sign out
      </Button>
      <ConfirmDialog
        open={open}
        title="Sign out?"
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        busy={busy}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setBusy(true)
          void signOut({ redirectTo: '/signin' })
        }}
      >
        <p>Nothing you have saved goes anywhere. You sign in again to write or to help.</p>
      </ConfirmDialog>
    </>
  )
}
