import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { getBreadcrumbLinkProps, getBreadcrumbsListProps, getBreadcrumbsNavProps } from '../dist/components/breadcrumbs/index.js'
import { getButtonProps, getLinkButtonProps } from '../dist/components/button/index.js'
import {
  createDisclosureCore,
  createDisclosureGroupCore,
  createDisclosureIds,
  getDisclosurePanelProps,
  getDisclosureTriggerProps,
  toggleDisclosureGroupKeys
} from '../dist/components/disclosure/index.js'
import {
  createFieldIds,
  getFieldInputProps,
  getFieldLabelProps,
  getFieldRootProps
} from '../dist/components/field/index.js'
import { getFileInputProps } from '../dist/components/file-trigger/index.js'
import { createFormValidationCore, getFormActionsProps, getFormProps } from '../dist/components/form/index.js'
import {
  getSearchFieldRootProps,
  resolveSearchFieldKeyAction
} from '../dist/components/search-field/index.js'
import { getSeparatorProps } from '../dist/components/separator/index.js'
import { canShowTextFieldClear, createTextFieldCore } from '../dist/components/text-field/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_ROOT = path.resolve(__dirname, '..')

function walkFiles(dir) {
  const result = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) result.push(...walkFiles(fullPath))
    else result.push(fullPath)
  }
  return result
}

describe('@pact-design/core Wave 1 component cores', () => {
  it('generates WAI-ARIA attributes for Separator, Button, FileTrigger, and Breadcrumbs', () => {
    assert.deepEqual(getSeparatorProps({ orientation: 'horizontal' }), {
      'data-orientation': 'horizontal',
      'data-emphasis': 'subtle'
    })
    assert.deepEqual(getSeparatorProps({ orientation: 'vertical', emphasis: 'strong' }), {
      role: 'separator',
      'aria-orientation': 'vertical',
      'data-orientation': 'vertical',
      'data-emphasis': 'strong'
    })
    assert.equal(getSeparatorProps({ decorative: true })['aria-hidden'], 'true')

    const btn = getButtonProps({ variant: 'outline', color: 'primary', size: 'sm', disabled: true })
    assert.equal(btn.type, 'button')
    assert.equal(btn.disabled, true)
    assert.equal(btn['data-variant'], 'outline')
    assert.equal(btn['data-color'], 'primary')

    const enabledLink = getLinkButtonProps({ href: '/docs' })
    assert.equal(enabledLink.href, '/docs')
    assert.equal(enabledLink['aria-disabled'], undefined)

    const disabledLink = getLinkButtonProps({ href: '/docs', disabled: true })
    assert.equal(disabledLink.href, undefined)
    assert.equal(disabledLink.role, 'link')
    assert.equal(disabledLink['aria-disabled'], 'true')
    assert.equal(disabledLink.tabIndex, -1)

    const fileInput = getFileInputProps({ accept: '.csv', multiple: true, directory: true })
    assert.equal(fileInput.type, 'file')
    assert.equal(fileInput.accept, '.csv')
    assert.equal(fileInput.multiple, true)
    assert.equal(fileInput.webkitdirectory, '')

    assert.equal(getBreadcrumbsNavProps()['aria-label'], 'Breadcrumb')
    assert.equal(getBreadcrumbsListProps({ size: 'lg' })['data-size'], 'lg')
    assert.equal(getBreadcrumbLinkProps({ href: '/home', current: true })['aria-current'], 'page')
    assert.equal(getBreadcrumbLinkProps({ href: '/home', current: true }).href, undefined)
    assert.equal(getBreadcrumbLinkProps({ href: '/home', disabled: true })['aria-disabled'], 'true')
  })

  it('wires Field, TextField, SearchField, and Form validation state', () => {
    const ids = createFieldIds('f1')
    assert.deepEqual(getFieldLabelProps({ ids }), { id: 'f1-label', htmlFor: 'f1-input' })

    const inputProps = getFieldInputProps({
      ids,
      hasDescription: true,
      hasError: true,
      invalid: true,
      required: true
    })
    assert.equal(inputProps.id, 'f1-input')
    assert.equal(inputProps['aria-describedby'], 'f1-error f1-description')
    assert.equal(inputProps['aria-invalid'], 'true')
    assert.equal(inputProps['aria-required'], 'true')
    assert.equal(getFieldRootProps({ disabled: true, invalid: true })['aria-disabled'], 'true')

    const tf = createTextFieldCore('hello')
    assert.equal(canShowTextFieldClear({ clearableEnabled: true, value: tf.store.getState().value }), true)
    tf.clear()
    assert.equal(tf.store.getState().value, '')
    assert.equal(canShowTextFieldClear({ clearableEnabled: true, value: tf.store.getState().value }), false)

    assert.equal(getSearchFieldRootProps({ empty: true })['data-empty'], '')
    assert.equal(resolveSearchFieldKeyAction({ key: 'Escape', value: 'abc' }), 'clear')
    assert.equal(resolveSearchFieldKeyAction({ key: 'Escape', value: '' }), null)
    assert.equal(resolveSearchFieldKeyAction({ key: 'Enter', value: 'abc' }), 'submit')

    const formCore = createFormValidationCore({ email: 'Invalid email' })
    assert.deepEqual(formCore.getFieldErrors('email'), ['Invalid email'])
    formCore.clearFieldError('email')
    assert.deepEqual(formCore.getFieldErrors('email'), [])
    formCore.syncExternalErrors({ email: ['Required', 'Must include @'] })
    assert.deepEqual(formCore.getFieldErrors('email'), ['Required', 'Must include @'])
    assert.equal(getFormProps({ gap: 'lg' })['data-gap'], 'lg')
    assert.equal(getFormActionsProps({ align: 'between' })['data-align'], 'between')
  })

  it('handles Disclosure and DisclosureGroup single/multiple accordion transitions', () => {
    const ids = createDisclosureIds('d1')
    const single = createDisclosureCore(false)
    assert.equal(single.toggle(), true)

    const trigger = getDisclosureTriggerProps({ ids, open: true, iconPosition: 'start' })
    const panel = getDisclosurePanelProps({ ids, open: true, indent: true })
    assert.equal(trigger['aria-expanded'], 'true')
    assert.equal(trigger['aria-controls'], 'd1-panel')
    assert.equal(panel.role, 'region')
    assert.equal(panel['aria-labelledby'], 'd1-trigger')
    assert.equal(panel.hidden, false)
    assert.equal(panel['data-indent'], 'aligned')

    assert.deepEqual(toggleDisclosureGroupKeys(['a'], 'b', false), ['b'])
    assert.deepEqual(toggleDisclosureGroupKeys(['a'], 'b', true), ['a', 'b'])
    assert.deepEqual(toggleDisclosureGroupKeys(['a', 'b'], 'a', true), ['b'])

    const group = createDisclosureGroupCore(['a'])
    assert.deepEqual(group.toggleKey('b', false), ['b'])
    assert.deepEqual(group.toggleKey('b', false), [])
  })

  it('enforces zero runtime dependencies and zero token/framework imports in dist/', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf-8'))
    assert.deepEqual(pkg.dependencies, {})
    const distDir = path.join(PACKAGE_ROOT, 'dist')
    for (const filePath of walkFiles(distDir)) {
      if (!filePath.endsWith('.js') && !filePath.endsWith('.d.ts')) continue
      const content = fs.readFileSync(filePath, 'utf-8')
      assert.doesNotMatch(content, /from\s+['"]react(?:-dom|-aria-components)?['"]/)
      assert.doesNotMatch(content, /from\s+['"]vue['"]/)
      assert.doesNotMatch(content, /from\s+['"]@pact-design\/tokens(?:\/[^'"]*)?['"]/)
    }
  })
})
