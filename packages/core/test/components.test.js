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
import {
  createCheckboxCore,
  createCheckboxGroupCore,
  createCheckboxGroupIds,
  getCheckboxGroupProps,
  getCheckboxInputProps
} from '../dist/components/checkbox/index.js'
import {
  createRadioGroupCore,
  createRadioGroupIds,
  getRadioGroupProps,
  getRadioInputProps
} from '../dist/components/radio/index.js'
import {
  computeSliderFillRange,
  findClosestThumbIndex,
  resolveSliderKeyValue,
  snapSliderValue,
  updateThumbValue,
  valueToPercent
} from '../dist/components/slider/index.js'
import { createSwitchCore, getSwitchInputProps } from '../dist/components/switch/index.js'
import {
  createTabPartIds,
  createTabsCore,
  getTabListProps,
  getTabPanelProps,
  getTabProps
} from '../dist/components/tab/index.js'
import {
  createToggleButtonGroupCore,
  getToggleButtonGroupProps,
  getToggleButtonProps
} from '../dist/components/toggle-button/index.js'
import {
  createTooltipCore,
  createTooltipGroup,
  getTooltipContentProps,
  getTooltipTriggerAriaProps
} from '../dist/components/tooltip/index.js'
import { filterAutocompleteItems } from '../dist/components/autocomplete/index.js'
import { createComboBoxIds, getComboBoxInputProps } from '../dist/components/combobox/index.js'
import { createListBoxCore, getListBoxOptionProps, getListBoxProps } from '../dist/components/listbox/index.js'
import { getMenuItemProps, getMenuProps } from '../dist/components/menu/index.js'
import { createSelectIds, getSelectTriggerProps, getSelectValueProps } from '../dist/components/select/index.js'
import {
  createStringFilter,
  createTypeaheadController,
  findNextEnabledIndex,
  normalizeFloatingPlacement,
  toggleCollectionSelection
} from '../dist/kernel/index.js'
import { createDialogIds, createOverlayOpenCore, getDialogProps } from '../dist/components/dialog/index.js'
import { getModalOverlayProps, getModalPanelProps } from '../dist/components/modal/index.js'
import { getPopoverContentProps } from '../dist/components/popover/index.js'
import { getSheetOverlayLayoutStyle, getSheetPanelProps } from '../dist/components/sheet/index.js'
import { getToastItemProps, getToastRegionProps, ToastQueue } from '../dist/components/toast/index.js'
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

  it('handles Checkbox, Radio, Switch, ToggleButton, Tab, Slider, and Tooltip cores', () => {
    const cb = createCheckboxCore(false)
    assert.equal(cb.toggle(), true)
    assert.equal(getCheckboxInputProps({ checked: true, indeterminate: true })['aria-checked'], 'mixed')
    const cbGroup = createCheckboxGroupCore(['a'])
    assert.deepEqual(cbGroup.toggleItem('b'), ['a', 'b'])
    assert.deepEqual(cbGroup.toggleItem('a'), ['b'])
    const cbGroupProps = getCheckboxGroupProps({ ids: createCheckboxGroupIds('cg'), hasLabel: true, hasError: true })
    assert.equal(cbGroupProps.role, 'group')
    assert.equal(cbGroupProps['aria-labelledby'], 'cg-label')
    assert.equal(cbGroupProps['aria-describedby'], 'cg-error')

    const rg = createRadioGroupCore('opt1')
    rg.setValue('opt2')
    assert.equal(rg.store.getState().value, 'opt2')
    assert.equal(getRadioGroupProps({ ids: createRadioGroupIds('rg'), orientation: 'horizontal' })['aria-orientation'], 'horizontal')
    assert.equal(getRadioInputProps({ name: 'plan', value: 'opt2', checked: true }).checked, true)

    const sw = createSwitchCore(false)
    assert.equal(sw.toggle(), true)
    const swProps = getSwitchInputProps({ checked: true })
    assert.equal(swProps.role, 'switch')
    assert.equal(swProps['aria-checked'], true)

    const tbg = createToggleButtonGroupCore(['left'])
    assert.deepEqual(tbg.toggleItem('left', { selectionMode: 'single', disallowEmptySelection: true }), ['left'])
    assert.deepEqual(tbg.toggleItem('center', { selectionMode: 'single', disallowEmptySelection: true }), ['center'])
    assert.deepEqual(tbg.toggleItem('right', { selectionMode: 'multiple', disallowEmptySelection: false }), ['center', 'right'])
    assert.equal(getToggleButtonProps({ pressed: true })['aria-pressed'], 'true')
    assert.equal(getToggleButtonGroupProps({ orientation: 'vertical' })['data-orientation'], 'vertical')

    const tabs = createTabsCore('t1')
    tabs.setValue('t2')
    const tabIds = createTabPartIds('tabs', 't2')
    assert.equal(getTabListProps({ variant: 'segmented', orientation: 'horizontal' })['aria-orientation'], 'horizontal')
    assert.equal(getTabProps({ ids: tabIds, selected: true })['aria-selected'], 'true')
    assert.equal(getTabProps({ ids: tabIds, selected: true })['aria-controls'], tabIds.panelId)
    assert.equal(getTabPanelProps({ ids: tabIds, selected: true }).hidden, false)
    assert.equal(getTabPanelProps({ ids: tabIds, selected: false }).hidden, true)

    assert.equal(snapSliderValue(0.30000000004, 0, 1, 0.1), 0.3)
    assert.equal(valueToPercent(25, 0, 100), 25)
    assert.equal(findClosestThumbIndex([20, 80], 70), 1)
    assert.deepEqual(updateThumbValue([20, 80], 0, 90, 0, 100, 1), [80, 80])
    assert.equal(resolveSliderKeyValue({ current: 50, key: 'ArrowRight', min: 0, max: 100, step: 5, orientation: 'horizontal', dir: 'ltr' }), 55)
    assert.equal(resolveSliderKeyValue({ current: 50, key: 'ArrowRight', min: 0, max: 100, step: 5, orientation: 'horizontal', dir: 'rtl' }), 45)
    assert.deepEqual(computeSliderFillRange([20, 70], 0, 100), { startPercent: 20, sizePercent: 50 })

    const tipGroup = createTooltipGroup(500)
    const tip = createTooltipCore({ id: 'tip-1', delay: 0, closeDelay: 0, group: tipGroup })
    tip.open()
    assert.equal(tip.store.getState().open, true)
    assert.equal(tipGroup.isWarm(), true)
    assert.equal(getTooltipTriggerAriaProps({ tooltipId: 'tip-1', open: true })['aria-describedby'], 'tip-1')
    assert.equal(getTooltipContentProps({ tooltipId: 'tip-1', side: 'bottom' })['data-placement'], 'bottom')
    assert.equal(normalizeFloatingPlacement('top start'), 'top-start')
    tip.cleanup()
  })

  it('handles Dialog, Popover, Modal, Sheet, and ToastQueue cores', () => {
    const dIds = createDialogIds('dlg')
    const dProps = getDialogProps({ ids: dIds, modal: true, hasTitle: true, hasDescription: true })
    assert.equal(dProps.role, 'dialog')
    assert.equal(dProps['aria-modal'], 'true')
    assert.equal(dProps['aria-labelledby'], 'dlg-title')
    assert.equal(dProps['aria-describedby'], 'dlg-description')

    const overlayCore = createOverlayOpenCore(false)
    assert.equal(overlayCore.toggle(), true)

    assert.equal(getPopoverContentProps({ side: 'bottom' })['data-placement'], 'bottom')
    assert.equal(getModalOverlayProps()['data-entering'], '')
    assert.equal(getModalPanelProps({ size: 'lg' })['data-size'], 'lg')
    assert.equal(getSheetOverlayLayoutStyle('left').justifyContent, 'flex-start')
    assert.equal(getSheetOverlayLayoutStyle('bottom').alignItems, 'flex-end')
    assert.equal(getSheetPanelProps({ position: 'right', size: 'sm' })['data-position'], 'right')

    const closedKeys = []
    const queue = new ToastQueue({ maxVisibleToasts: 2, defaultTimeout: 0 })
    const k1 = queue.add({ title: 'One' }, { onClose: () => closedKeys.push('one') })
    const k2 = queue.add({ title: 'Two' })
    const k3 = queue.add({ title: 'Three' })
    assert.equal(queue.store.getState().visibleToasts.length, 2)
    queue.close(k1)
    assert.deepEqual(closedKeys, ['one'])
    assert.deepEqual(queue.store.getState().visibleToasts.map((t) => t.key), [k2, k3])
    queue.clear()
    assert.equal(queue.store.getState().visibleToasts.length, 0)

    assert.equal(getToastRegionProps({ placement: 'top-end' })['data-placement'], 'top-end')
    assert.equal(getToastItemProps({ color: 'danger' }).role, 'alert')
    assert.equal(getToastItemProps({ color: 'info' }).role, 'status')
  })

  it('handles collection navigation, typeahead, filtering, and Wave 4 picker cores', () => {
    const items = [
      { id: 'alpha', textValue: 'Alpha' },
      { id: 'beta', textValue: 'Beta', disabled: true },
      { id: 'gamma', textValue: 'Gamma' },
      { id: 'grape', textValue: 'Grape' }
    ]
    assert.equal(findNextEnabledIndex(items, 0, 1), 2)
    assert.equal(findNextEnabledIndex(items, 0, -1), 3)

    const typeahead = createTypeaheadController(500)
    assert.equal(typeahead.push('g', items, 0), 2)
    assert.equal(typeahead.push('r', items, 2), 3)
    typeahead.reset()

    const filter = createStringFilter({ sensitivity: 'base' })
    assert.equal(filter.contains('Pact Design', 'design'), true)
    assert.equal(filter.startsWith('Pact Design', 'pact'), true)
    assert.equal(filter.contains('Pact Design', 'vue'), false)
    assert.deepEqual(filterAutocompleteItems(items, 'gr').map((i) => i.id), ['grape'])

    assert.deepEqual(
      toggleCollectionSelection({ current: ['alpha'], id: 'alpha', selectionMode: 'single', disallowEmptySelection: true }),
      ['alpha']
    )
    assert.deepEqual(
      toggleCollectionSelection({ current: ['alpha'], id: 'gamma', selectionMode: 'multiple' }),
      ['alpha', 'gamma']
    )

    const lb = createListBoxCore(['alpha'])
    assert.deepEqual(lb.toggleKey('gamma', 'multiple'), ['alpha', 'gamma'])
    assert.equal(getListBoxProps({ surface: 'bordered', selectionMode: 'multiple' })['aria-multiselectable'], 'true')
    assert.equal(getListBoxOptionProps({ optionId: 'opt-1', selected: true, focused: true })['data-focused'], '')

    assert.equal(getMenuProps({ ariaLabel: 'Actions' }).role, 'menu')
    assert.equal(getMenuItemProps({ optionId: 'm-1', selectionMode: 'multiple', selected: true }).role, 'menuitemcheckbox')
    assert.equal(getMenuItemProps({ optionId: 'm-2', color: 'danger' })['data-color'], 'danger')

    const sIds = createSelectIds('sel')
    const sTrigger = getSelectTriggerProps({ ids: sIds, open: true, hasClear: true, hasLabel: true })
    assert.equal(sTrigger['aria-expanded'], 'true')
    assert.equal(sTrigger['aria-controls'], 'sel-listbox')
    assert.equal(sTrigger['aria-labelledby'], 'sel-label sel-value')
    assert.equal(sTrigger['data-has-clear'], '')
    assert.equal(getSelectValueProps({ isPlaceholder: true })['data-placeholder'], '')

    const cIds = createComboBoxIds('cbx')
    const cInput = getComboBoxInputProps({ ids: cIds, open: true, activeDescendantId: 'opt-2' })
    assert.equal(cInput.role, 'combobox')
    assert.equal(cInput['aria-activedescendant'], 'opt-2')
  })

  it('enforces framework-agnostic runtime dependencies and zero token/framework imports in dist/', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf-8'))
    assert.deepEqual(Object.keys(pkg.dependencies), ['@zag-js/popper'])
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
