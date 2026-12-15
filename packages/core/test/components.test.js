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
  createPanelGroupCore,
  getPanelBodyProps,
  getPanelFooterProps,
  getPanelGroupProps,
  getPanelHeaderProps,
  getPanelProps,
  getPanelResizeHandleProps,
  normalizePanelConstraints,
  normalizePanelLayout,
  resetPanelPairLayout,
  resizePanelLayout,
  resolveNextPanelLayer,
  resolvePanelHandleKeyAction,
  resolvePanelLayer,
  togglePanelCollapse
} from '../dist/components/panel/index.js'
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
  getFloatingContainerStyle,
  getPlacementSide,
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
import {
  CalendarDate,
  formatCalendarHeading,
  getCalendarCellProps,
  getCalendarMonthMatrix,
  getCalendarWeekdayNames,
  resolveCalendarKeyDate
} from '../dist/components/calendar/index.js'
import {
  applyDateSegmentDigit,
  buildDateSegments,
  clearDateSegment,
  getDateSegmentProps,
  stepDateSegment
} from '../dist/components/date-field/index.js'
import { createDatePickerIds, getDatePickerGroupProps, getDatePickerTriggerProps } from '../dist/components/date-picker/index.js'
import { createTreeCore, getTreeItemProps, getTreeProps, resolveTreeKeyAction } from '../dist/components/tree/index.js'
import { createVirtualizerCore } from '../dist/components/virtualizer/index.js'
import {
  computeNextTableSort,
  createTanStackTableInstance,
  getTableColumnProps,
  getTableResizerProps,
  sortDescriptorToTanStack
} from '../dist/components/table/index.js'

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
    assert.equal(getPlacementSide('bottom-end'), 'bottom')
    assert.equal(getFloatingContainerStyle({ strategy: 'fixed', sameWidth: true }).width, 'var(--reference-width)')
    assert.equal(getFloatingContainerStyle({ strategy: 'fixed', sameWidth: false }).minWidth, 'max-content')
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

  it('handles Wave 5 Calendar, DateField, DatePicker, Tree, Virtualizer, and Table cores', () => {
    const dec = new CalendarDate(2026, 12, 13)
    const weekdays = getCalendarWeekdayNames('en-US', 'UTC')
    assert.equal(weekdays.length, 7)
    const weeks = getCalendarMonthMatrix(dec, 'en-US')
    assert.ok(weeks.length >= 4 && weeks.length <= 6)
    assert.equal(weeks[0].length, 7)
    assert.match(formatCalendarHeading(dec, 'en-US', 'UTC'), /2026/)
    const nextDay = resolveCalendarKeyDate({ focusedDate: dec, key: 'ArrowRight', locale: 'en-US', dir: 'ltr' })
    assert.equal(nextDay?.day, 14)
    const cellProps = getCalendarCellProps({
      date: dec,
      visibleMonth: dec,
      selected: true,
      focused: true,
      today: true,
      ariaLabel: 'Sunday, December 13, 2026'
    })
    assert.equal(cellProps['data-selected'], '')
    assert.equal(cellProps['data-today'], '')

    const segments = buildDateSegments({ value: dec, locale: 'en-US' })
    assert.ok(segments.some((s) => s.type === 'year' && s.text === '2026'))
    assert.ok(segments.some((s) => s.type === 'month' && s.text === '12'))
    assert.ok(segments.some((s) => s.type === 'day' && s.text === '13'))
    const stepped = stepDateSegment({ type: 'month', draft: { year: 2026, month: 12, day: 13 }, delta: 1 })
    assert.equal(stepped.nextValue?.month, 1)
    const typed = applyDateSegmentDigit({ type: 'day', draft: { year: 2026, month: 12 }, digit: '5', entered: '2' })
    assert.equal(typed.nextValue?.day, 25)
    assert.equal(typed.advance, true)
    const cleared = clearDateSegment({ type: 'day', draft: { year: 2026, month: 12, day: 25 } })
    assert.equal(cleared.nextValue, null)
    const segProps = getDateSegmentProps({ segment: segments.find((s) => s.type === 'year') })
    assert.equal(segProps.role, 'spinbutton')

    const dpIds = createDatePickerIds('dp')
    assert.equal(getDatePickerGroupProps({ ids: dpIds, hasLabel: true })['aria-labelledby'], 'dp-label')
    assert.equal(getDatePickerTriggerProps({ ids: dpIds, open: true })['aria-controls'], 'dp-dialog')

    const treeCore = createTreeCore({ defaultExpandedKeys: ['docs'] })
    assert.deepEqual(treeCore.toggleExpand('docs'), [])
    assert.deepEqual(treeCore.expand('docs'), ['docs'])
    assert.deepEqual(treeCore.toggleSelect('readme', 'multiple'), ['readme'])
    const treeEntries = [
      { id: 'docs', textValue: 'Docs', level: 1, parentId: null, hasChildren: true, posInSet: 1, setSize: 1 },
      { id: 'readme', textValue: 'README', level: 2, parentId: 'docs', hasChildren: false, posInSet: 1, setSize: 1 }
    ]
    assert.deepEqual(
      resolveTreeKeyAction({ key: 'ArrowRight', items: treeEntries, currentIndex: 0, expandedKeys: ['docs'] }),
      { type: 'focus', index: 1 }
    )
    assert.deepEqual(
      resolveTreeKeyAction({ key: 'ArrowLeft', items: treeEntries, currentIndex: 1, expandedKeys: ['docs'] }),
      { type: 'focus', index: 0 }
    )
    assert.equal(getTreeProps({ selectionMode: 'multiple' })['aria-multiselectable'], 'true')
    assert.equal(
      getTreeItemProps({
        optionId: 't-1',
        level: 2,
        posInSet: 1,
        setSize: 1,
        hasChildren: false,
        expanded: false,
        selected: true,
        focused: true
      })['aria-level'],
      2
    )

    const virt = createVirtualizerCore({
      count: 100,
      getScrollElement: () => null,
      estimateSize: () => 40,
      initialRect: { width: 600, height: 200 }
    })
    assert.equal(virt.store.getState().totalSize, 4000)
    assert.ok(virt.store.getState().items.length > 0 && virt.store.getState().items.length < 100)

    const table = createTanStackTableInstance({
      data: [
        { id: '2', name: 'Zeta' },
        { id: '1', name: 'Alpha' }
      ],
      columns: [
        { id: 'name', accessor: 'name', allowsSorting: true, resizable: true, size: 180 }
      ],
      getRowId: (row) => row.id,
      sorting: sortDescriptorToTanStack({ column: 'name', direction: 'ascending' })
    })
    assert.deepEqual(table.getSortedRowModel().rows.map((r) => r.original.name), ['Alpha', 'Zeta'])
    assert.deepEqual(computeNextTableSort({ column: 'name', direction: 'ascending' }, 'name'), {
      column: 'name',
      direction: 'descending'
    })
    assert.equal(getTableColumnProps({ allowsSorting: true, sortDirection: 'ascending' })['aria-sort'], 'ascending')
    assert.equal(
      getTableResizerProps({ resizing: true, columnLabel: 'Name', width: 180, minWidth: 60, maxWidth: 400 })['data-resizing'],
      ''
    )
  })

  it('implements Panel layer stepping, cascading layout math, collapsible snapping, RTL keyboard actions, and ARIA prop-getters', () => {
    assert.equal(resolveNextPanelLayer(undefined), 'base')
    assert.equal(resolveNextPanelLayer('base'), 'layer-1')
    assert.equal(resolveNextPanelLayer('layer-1'), 'layer-2')
    assert.equal(resolveNextPanelLayer('layer-2'), 'layer-1')
    assert.equal(resolvePanelLayer('auto', 'base'), 'layer-1')
    assert.equal(resolvePanelLayer('layer-2', 'base'), 'layer-2')

    const constraints = [
      normalizePanelConstraints({ id: 'left', defaultSize: 20, minSize: 15, maxSize: 80, collapsible: true, collapsedSize: 0 }),
      normalizePanelConstraints({ id: 'center', defaultSize: 60, minSize: 20, maxSize: 80 }),
      normalizePanelConstraints({ id: 'right', defaultSize: 20, minSize: 15, maxSize: 80 })
    ]

    const normalized = normalizePanelLayout(constraints)
    assert.deepEqual(normalized, [20, 60, 20])

    // Cascading resize: growing left by +45 pushes center to minSize (20) and cascades remaining 5 into right (20 -> 15)
    const cascaded = resizePanelLayout(normalized, 0, 45, constraints)
    assert.deepEqual(cascaded, [65, 20, 15])

    // Snap-collapse left when dragged past halfway below minSize (20 -> 15 uses 5, leftover 10 >= 7.5 threshold)
    const collapsed = resizePanelLayout(normalized, 0, -15, constraints)
    assert.deepEqual(collapsed, [0, 80, 20])

    // Snap-expand collapsed left when dragged past halfway to minSize (+10 >= 7.5)
    const expanded = resizePanelLayout(collapsed, 0, 10, constraints)
    assert.deepEqual(expanded, [15, 65, 20])

    // Double-click pair reset restores proportional default split for pair [0, 1] while preserving pane 2
    const reset = resetPanelPairLayout([50, 30, 20], 0, constraints, normalized)
    assert.deepEqual(reset, [20, 60, 20])

    // Toggle collapse saves and restores previous expanded size
    const toggledClosed = togglePanelCollapse([25, 55, 20], 0, constraints, {})
    assert.deepEqual(toggledClosed.sizes, [0, 80, 20])
    const toggledOpen = togglePanelCollapse(toggledClosed.sizes, 0, constraints, toggledClosed.lastExpandedSizes)
    assert.deepEqual(toggledOpen.sizes, [25, 55, 20])

    // Mismatched constraints length (e.g. pane unmounted mid-drag) safely returns currentSizes
    assert.deepEqual(resizePanelLayout([20, 60, 20], 0, -15, constraints.slice(0, 2)), [20, 60, 20])
    assert.deepEqual(resetPanelPairLayout([20, 60, 20], 0, constraints.slice(0, 2), normalized), [20, 60, 20])
    assert.deepEqual(togglePanelCollapse([20, 60, 20], 0, constraints.slice(0, 2), {}).sizes, [20, 60, 20])

    // RTL-aware keyboard actions
    assert.deepEqual(
      resolvePanelHandleKeyAction({ key: 'ArrowRight', orientation: 'horizontal', dir: 'ltr', step: 5 }),
      { type: 'delta', delta: 5 }
    )
    assert.deepEqual(
      resolvePanelHandleKeyAction({ key: 'ArrowRight', orientation: 'horizontal', dir: 'rtl', step: 5, shiftKey: true }),
      { type: 'delta', delta: -10 }
    )
    assert.deepEqual(
      resolvePanelHandleKeyAction({ key: 'ArrowDown', orientation: 'vertical', dir: 'ltr', step: 5 }),
      { type: 'delta', delta: 5 }
    )
    assert.deepEqual(
      resolvePanelHandleKeyAction({ key: 'Enter', orientation: 'horizontal', dir: 'ltr' }),
      { type: 'toggle-collapse' }
    )

    // Store & WAI-ARIA prop-getters
    const groupCore = createPanelGroupCore(normalized)
    assert.deepEqual(groupCore.resize(0, 10, constraints), [30, 50, 20])
    assert.equal(getPanelProps({ layer: 'layer-1', radius: 'md', borderWidth: 'sm' }).role, undefined)
    assert.equal(getPanelProps({ hasAccessibleName: true }).role, 'region')
    assert.equal(getPanelHeaderProps({ divided: false })['data-divided'], 'false')
    assert.equal(getPanelBodyProps({ padding: 'sm' })['data-padding'], 'sm')
    assert.equal(getPanelFooterProps({ divided: true })['data-divided'], '')
    assert.equal(getPanelGroupProps({ orientation: 'vertical', gap: 'xs' })['data-orientation'], 'vertical')

    const handleProps = getPanelResizeHandleProps({
      groupOrientation: 'horizontal',
      valueNow: 24.6,
      valueMin: 15,
      valueMax: 80,
      controlsId: 'left',
      resizing: true
    })
    assert.equal(handleProps.role, 'separator')
    assert.equal(handleProps['aria-orientation'], 'vertical')
    assert.equal(handleProps['aria-valuenow'], 25)
    assert.equal(handleProps['aria-controls'], 'left')
    assert.equal(handleProps['data-resizing'], '')
  })

  it('enforces framework-agnostic runtime dependencies and zero token/framework imports in dist/', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf-8'))
    assert.deepEqual(Object.keys(pkg.dependencies).sort(), [
      '@floating-ui/dom',
      '@internationalized/date',
      '@tanstack/table-core',
      '@tanstack/virtual-core'
    ])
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
