import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Button } from './button'
import { Field } from './field'
import { Input } from './input'
import { Switch } from './switch'

/**
 * Phase 16, item A.3 — the parts of Inkwell's components that a screen reader
 * depends on, as markup: a field's label, hint and error belong to its
 * control; a switch is a checkbox that says it is a switch; a busy button says
 * so and keeps its label for the next press.
 */
function attribute(html: string, element: string, name: string): string | undefined {
  const tag = new RegExp(`<${element}\\b[^>]*>`, 'u').exec(html)?.[0] ?? ''
  return new RegExp(`\\s${name}="([^"]*)"`, 'u').exec(tag)?.[1]
}

describe('Field', () => {
  it('ties the label, the hint and the error to the control', () => {
    const html = renderToStaticMarkup(
      <Field label="Title" hint="You can change it later." error="A title is needed.">
        {(control) => <Input {...control} />}
      </Field>,
    )
    const id = attribute(html, 'input', 'id')
    expect(id).toBeTruthy()
    expect(attribute(html, 'label', 'for')).toBe(id)
    const describedBy = attribute(html, 'input', 'aria-describedby')?.split(' ') ?? []
    expect(describedBy).toHaveLength(2)
    for (const part of describedBy) expect(html).toContain(`id="${part}"`)
    expect(attribute(html, 'input', 'aria-invalid')).toBe('true')
    expect(html).toContain('role="alert"')
  })

  it('says nothing extra when there is no hint or error', () => {
    const html = renderToStaticMarkup(
      <Field label="Title">{(control) => <Input {...control} />}</Field>,
    )
    expect(attribute(html, 'input', 'aria-describedby')).toBeUndefined()
    expect(attribute(html, 'input', 'aria-invalid')).toBeUndefined()
  })

  it('writes the counter beside the label', () => {
    const html = renderToStaticMarkup(
      <Field label="Title" counter="12 of 120 characters" counterTone="good">
        {(control) => <Input {...control} />}
      </Field>,
    )
    expect(html).toContain('12 of 120 characters')
    expect(html).toContain('text-leaf-ink')
  })
})

describe('Switch', () => {
  it('is a checkbox with the role of a switch, and keeps its state', () => {
    const on = renderToStaticMarkup(<Switch aria-label="Weekly digest" defaultChecked />)
    expect(attribute(on, 'input', 'type')).toBe('checkbox')
    expect(attribute(on, 'input', 'role')).toBe('switch')
    expect(on).toContain('checked=""')
    const off = renderToStaticMarkup(<Switch aria-label="Weekly digest" />)
    expect(off).not.toContain('checked=""')
  })
})

describe('Button', () => {
  it('is a plain button unless told otherwise, so it never submits by surprise', () => {
    expect(attribute(renderToStaticMarkup(<Button>Not now</Button>), 'button', 'type')).toBe(
      'button',
    )
  })

  it('says it is busy, and keeps the label so the button keeps its size and its name', () => {
    const html = renderToStaticMarkup(<Button busy>Send it</Button>)
    expect(attribute(html, 'button', 'aria-busy')).toBe('true')
    expect(html).toContain('Send it')
    expect(html).toContain('<svg')
    // Hidden with `visibility`, the label would leave the button nameless while it works.
    expect(html).not.toContain('invisible')
  })
})
