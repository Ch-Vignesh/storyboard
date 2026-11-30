/**
 * Copies text for a button that says "Copy", and says whether it worked.
 *
 * The clipboard API first. Where it is missing (a page not served over HTTPS)
 * or refused, the way before it: a hidden field, selected, and the browser's
 * own copy command. Two of the three copy buttons called the API alone, and
 * where it was missing the press threw and said nothing (phase 16, item D.5).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return copyByCommand(text)
  }
}

/** The way before the clipboard API, for browsers and origins without it. */
function copyByCommand(text: string): boolean {
  const field = document.createElement('textarea')
  field.value = text
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  field.select()
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  field.remove()
  return copied
}
