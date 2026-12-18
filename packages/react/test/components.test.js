import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseDate } from '@internationalized/date'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { getElementRef } from '../dist/internal/index.js'
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertHeader,
  AlertTitle,
  Autocomplete,
  AutocompleteItem,
  Badge,
  Breadcrumbs,
  Button,
  Calendar,
  Checkbox,
  CheckboxGroup,
  Chip,
  ComboBox,
  ComboBoxItem,
  DateField,
  DatePicker,
  Disclosure,
  DisclosureGroup,
  DisclosureHeader,
  DisclosureIcon,
  DisclosurePanel,
  FileTrigger,
  Form,
  clampPage,
  formatBadgeContent,
  getPaginationRange,
  ListBox,
  ListBoxItem,
  MenuTrigger,
  ModalCloseButton,
  PactProvider,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  Radio,
  RadioGroup,
  ResizableTableContainer,
  resolveBadgePlacement,
  resolveVirtualLayout,
  SearchField,
  Select,
  SelectItem,
  Separator,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableColumnResizer,
  TableHeader,
  TableRow,
  TextField,
  ToggleButton,
  Virtualizer
} from '../dist/index.js'

const h = React.createElement

function CustomSvgIcon({ className }) {
  return h('svg', { className, 'data-custom-icon': 'component' })
}

describe('@pact-design/react component contracts (SSR)', () => {
  it('binds disabled consistently across core-powered and RAC controls', () => {
    const selectDisabled = renderToStaticMarkup(
      h(
        Select,
        { label: 'Role', disabled: true, defaultValue: 'admin' },
        h(SelectItem, { id: 'admin' }, 'Admin')
      )
    )
    assert.match(selectDisabled, /aria-disabled="true"/)
    assert.match(selectDisabled, /<button[^>]*disabled=""/)
    assert.doesNotMatch(selectDisabled, /<div[^>]*\sdisabled(?:=|\s|>)/)

    const datePickerDisabled = renderToStaticMarkup(
      h(DatePicker, { label: 'Release', disabled: true, defaultValue: parseDate('2026-11-18') })
    )
    assert.match(datePickerDisabled, /aria-disabled="true"/)
    assert.match(datePickerDisabled, /<button[^>]*disabled=""/)

    const autocompleteDisabled = renderToStaticMarkup(
      h(
        Autocomplete,
        { label: 'Search', disabled: true },
        h(AutocompleteItem, { id: 'a' }, 'Alpha')
      )
    )
    assert.match(autocompleteDisabled, /class="pd-field" aria-disabled="true"/)
    assert.match(autocompleteDisabled, /<input[^>]*disabled=""/)

    const fileTriggerDisabled = renderToStaticMarkup(
      h(FileTrigger, { disabled: true, label: 'Upload' })
    )
    assert.match(fileTriggerDisabled, /<button[^>]*disabled=""/)

    const buttonDisabled = renderToStaticMarkup(h(Button, { disabled: true }, 'Save'))
    assert.match(buttonDisabled, /<button[^>]*disabled=""/)

    const switchDisabled = renderToStaticMarkup(h(Switch, { disabled: true, label: 'Notify' }))
    assert.match(switchDisabled, /<input[^>]*disabled=""/)
  })

  it('supports clearable defaults, opt-in/opt-out, and custom clear icons', () => {
    // SearchField defaults to clearable=true
    const searchDefault = renderToStaticMarkup(h(SearchField, { label: 'Find', defaultValue: 'abc' }))
    assert.match(searchDefault, /pd-search-field-clear/)

    // SearchField clearable={false} hides the clear button
    const searchNoClear = renderToStaticMarkup(h(SearchField, { label: 'Find', clearable: false, defaultValue: 'abc' }))
    assert.doesNotMatch(searchNoClear, /pd-search-field-clear/)

    // Custom component icon via clearable={{ icon: Component }}
    const textFieldClear = renderToStaticMarkup(
      h(TextField, {
        label: 'Name',
        defaultValue: 'Pact',
        clearable: { icon: CustomSvgIcon, label: 'Clear name' }
      })
    )
    assert.match(textFieldClear, /pd-field-clear/)
    assert.match(textFieldClear, /aria-label="Clear name"/)
    assert.match(textFieldClear, /data-custom-icon="component"/)

    // Disabled clearable field hides clear button
    const textFieldDisabledClear = renderToStaticMarkup(
      h(TextField, { label: 'Name', defaultValue: 'Pact', clearable: true, disabled: true })
    )
    assert.doesNotMatch(textFieldDisabledClear, /pd-field-clear/)

    // Select renders clear button as a sibling (never nested inside trigger <button>)
    const selectClear = renderToStaticMarkup(
      h(
        Select,
        { label: 'Role', clearable: true, defaultValue: 'admin' },
        h(SelectItem, { id: 'admin' }, 'Admin')
      )
    )
    assert.match(selectClear, /pd-select-control/)
    assert.match(selectClear, /pd-select-clear/)
    assert.doesNotMatch(selectClear, /<button[^>]*>(?:(?!<\/button>)[\s\S])*<button/)

    // ComboBox, DatePicker, DateField clearable render clear button when value is set
    const comboClear = renderToStaticMarkup(
      h(
        ComboBox,
        { label: 'Region', clearable: true, defaultValue: 'taipei' },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei')
      )
    )
    assert.match(comboClear, /pd-field-clear/)

    const datePickerClear = renderToStaticMarkup(
      h(DatePicker, { label: 'Date', clearable: true, defaultValue: parseDate('2026-11-18') })
    )
    assert.match(datePickerClear, /pd-field-clear/)

    const dateFieldClear = renderToStaticMarkup(
      h(DateField, { label: 'Date', clearable: true, defaultValue: parseDate('2026-11-18') })
    )
    assert.match(dateFieldClear, /pd-field-clear/)
  })

  it('supports selectionMode="multiple" on Select and ComboBox', () => {
    const multiSelect = renderToStaticMarkup(
      h(
        Select,
        { label: 'Roles', selectionMode: 'multiple', defaultValue: ['viewer', 'admin'] },
        h(SelectItem, { id: 'viewer' }, 'Viewer'),
        h(SelectItem, { id: 'editor' }, 'Editor'),
        h(SelectItem, { id: 'admin' }, 'Admin')
      )
    )
    assert.match(multiSelect, /Viewer/)
    assert.match(multiSelect, /Admin/)

    const multiCombo = renderToStaticMarkup(
      h(
        ComboBox,
        { label: 'Regions', selectionMode: 'multiple', defaultValue: ['taipei', 'tokyo'] },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei'),
        h(ComboBoxItem, { id: 'tokyo' }, 'Tokyo'),
        h(ComboBoxItem, { id: 'london' }, 'London')
      )
    )
    assert.match(multiCombo, /pd-field-group-multiline/)
    assert.match(multiCombo, /pd-combobox-tags/)
    assert.match(multiCombo, /pd-combobox-tag-label">Taipei/)
    assert.match(multiCombo, /pd-combobox-tag-label">Tokyo/)
    assert.match(multiCombo, /aria-label="Remove Taipei"/)
  })

  it('allows per-component icon customization with both components and JSX elements', () => {
    const customElement = h('span', { 'data-custom-icon': 'element' }, '*')

    const selectHtml = renderToStaticMarkup(
      h(
        Select,
        { label: 'Role', icons: { chevron: CustomSvgIcon } },
        h(SelectItem, { id: 'a' }, 'A')
      )
    )
    assert.match(selectHtml, /data-custom-icon="component"/)
    assert.match(selectHtml, /pd-select-chevron/)

    const checkboxHtml = renderToStaticMarkup(
      h(Checkbox, { label: 'Agree', defaultChecked: true, icons: { check: customElement } })
    )
    assert.match(checkboxHtml, /data-custom-icon="element"/)
    assert.match(checkboxHtml, /pd-checkbox-icon/)

    const calendarHtml = renderToStaticMarkup(
      h(Calendar, {
        'aria-label': 'Calendar',
        icons: { previous: CustomSvgIcon, next: customElement }
      })
    )
    assert.match(calendarHtml, /data-custom-icon="component"/)
    assert.match(calendarHtml, /data-custom-icon="element"/)

    const disclosureHtml = renderToStaticMarkup(
      h(Disclosure, { title: 'Details', icons: { chevron: CustomSvgIcon } }, 'Body')
    )
    assert.match(disclosureHtml, /data-custom-icon="component"/)

    const breadcrumbsHtml = renderToStaticMarkup(
      h(Breadcrumbs, {
        items: [{ label: 'Home', href: '/' }, { label: 'Docs' }],
        icons: { separator: '/' }
      })
    )
    assert.match(breadcrumbsHtml, />\/<\/span>/)

    const closeBtnHtml = renderToStaticMarkup(
      h(ModalCloseButton, { icons: { close: CustomSvgIcon } })
    )
    assert.match(closeBtnHtml, /data-custom-icon="component"/)
    assert.match(closeBtnHtml, /pd-dialog-close-icon/)
    assert.match(closeBtnHtml, /pd-button/)
    assert.match(closeBtnHtml, /data-icon=""/)
  })

  it('renders Pact Design atomic Button inside composite components and preserves disabled context', () => {
    const comboHtml = renderToStaticMarkup(
      h(
        ComboBox,
        { label: 'Region', clearable: true, defaultValue: 'taipei' },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei')
      )
    )
    assert.match(comboHtml, /pd-button pd-field-button pd-field-clear/)
    assert.match(comboHtml, /data-variant="ghost"[^>]*data-icon=""/)

    const comboDisabledHtml = renderToStaticMarkup(
      h(
        ComboBox,
        { label: 'Region', disabled: true, defaultValue: 'taipei' },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei')
      )
    )
    assert.match(comboDisabledHtml, /<button[^>]*disabled=""[^>]*pd-button pd-field-button/)

    const calendarHtml = renderToStaticMarkup(h(Calendar, { 'aria-label': 'Calendar' }))
    assert.match(calendarHtml, /pd-button pd-calendar-nav-btn/)

    const disclosureHtml = renderToStaticMarkup(h(Disclosure, { title: 'Details' }, 'Body'))
    assert.match(disclosureHtml, /pd-button pd-disclosure-trigger/)
  })

  it('resolves Virtualizer layout presets and virtualizes collections', () => {
    assert.equal(resolveVirtualLayout(), 'list')
    assert.equal(resolveVirtualLayout('list'), 'list')
    assert.equal(resolveVirtualLayout('table'), 'table')
    assert.equal(resolveVirtualLayout('grid'), 'grid')
    assert.equal(resolveVirtualLayout('waterfall'), 'waterfall')

    const virtualListHtml = renderToStaticMarkup(
      h(
        Virtualizer,
        { layout: 'list', layoutOptions: { rowHeight: 32 } },
        h(
          ListBox,
          { 'aria-label': 'Virtual items', items: [{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }] },
          (item) => h(ListBoxItem, { id: item.id }, item.name)
        )
      )
    )
    assert.match(virtualListHtml, /pd-listbox/)
    assert.match(virtualListHtml, /data-virtual=""/)
    assert.match(virtualListHtml, /role="listbox"/)

    const plainListHtml = renderToStaticMarkup(
      h(
        ListBox,
        { 'aria-label': 'Plain items', items: [{ id: '1', name: 'Alpha' }] },
        (item) => h(ListBoxItem, { id: item.id }, item.name)
      )
    )
    assert.match(plainListHtml, /pd-listbox/)
    assert.doesNotMatch(plainListHtml, /data-virtual/)

    const standaloneVirtualTableHtml = renderToStaticMarkup(
      h(
        Virtualizer,
        { layout: 'table', layoutOptions: { rowHeight: 40, headingHeight: 36 } },
        h(
          Table,
          { 'aria-label': 'Standalone virtual table' },
          h(TableHeader, null, h(TableColumn, { id: 'name', isRowHeader: true }, 'Name')),
          h(TableBody, null, h(TableRow, { id: '1' }, h(TableCell, null, 'Row 1')))
        )
      )
    )
    assert.match(standaloneVirtualTableHtml, /<div[^>]*class="pd-table"/)
    assert.match(standaloneVirtualTableHtml, /data-virtual=""/)
  })

  it('supports Table compositional slots, data shorthand, sorting, selection, resizable, and virtual mode', () => {
    // Compositional slots with sorting, selection checkboxes, and disabled row
    const slotTableHtml = renderToStaticMarkup(
      h(
        Table,
        {
          'aria-label': 'Users',
          size: 'sm',
          striped: true,
          bordered: true,
          selectionMode: 'multiple',
          sortDescriptor: { column: 'name', direction: 'ascending' }
        },
        h(
          TableHeader,
          null,
          h(TableColumn, { id: 'name', isRowHeader: true, allowsSorting: true, icons: { sortAsc: CustomSvgIcon } }, 'Name'),
          h(TableColumn, { id: 'role', allowsSorting: true, align: 'end' }, 'Role')
        ),
        h(
          TableBody,
          null,
          h(
            TableRow,
            { id: '1' },
            h(TableCell, null, 'Ada'),
            h(TableCell, { align: 'end', truncate: true }, 'Admin')
          ),
          h(
            TableRow,
            { id: '2', disabled: true },
            h(TableCell, null, 'Grace'),
            h(TableCell, { align: 'end' }, 'Maintainer')
          )
        )
      )
    )
    assert.match(slotTableHtml, /<table[^>]*class="pd-table"/)
    assert.match(slotTableHtml, /data-size="sm"/)
    assert.match(slotTableHtml, /data-striped=""/)
    assert.match(slotTableHtml, /data-bordered=""/)
    assert.match(slotTableHtml, /pd-table-selection-column/)
    assert.match(slotTableHtml, /pd-table-selection-cell/)
    assert.match(slotTableHtml, /pd-checkbox/)
    assert.match(slotTableHtml, /data-custom-icon="component"/)
    assert.match(slotTableHtml, /data-sort-direction="ascending"/)
    assert.match(slotTableHtml, /data-align="end"/)
    assert.match(slotTableHtml, /data-truncate=""/)
    assert.match(slotTableHtml, /data-disabled="true"/)
    assert.match(slotTableHtml, /Ada/)
    assert.match(slotTableHtml, /Grace/)

    // Data-driven shorthand (columns + data) with resizable container
    const dataTableHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Projects',
        resizable: true,
        columns: [
          { id: 'name', header: 'Project', isRowHeader: true, defaultWidth: 200 },
          { id: 'status', header: 'Status', renderCell: (row) => `${row.status}!` }
        ],
        data: [
          { id: 'p1', name: 'Pact Tokens', status: 'Active' },
          { id: 'p2', name: 'Pact React', status: 'Beta' }
        ]
      })
    )
    assert.match(dataTableHtml, /pd-table-container/)
    assert.match(dataTableHtml, /pd-table-resizer/)
    assert.match(dataTableHtml, /Pact Tokens/)
    assert.match(dataTableHtml, /Active!/)

    // Built-in virtual scrolling renders div grid with data-virtual and custom height variable
    const virtualTableHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Virtual Table',
        virtual: { height: 360, rowHeight: 36 },
        columns: [
          { id: 'id', header: 'ID', isRowHeader: true },
          { id: 'label', header: 'Label' }
        ],
        items: [
          { id: 'r1', label: 'Row 1' },
          { id: 'r2', label: 'Row 2' }
        ]
      })
    )
    assert.match(virtualTableHtml, /<div[^>]*class="pd-table"/)
    assert.match(virtualTableHtml, /data-virtual=""/)
    assert.match(virtualTableHtml, /--pd-component-table-virtual-height:360px/)

    // Explicit ResizableTableContainer + TableColumnResizer composition
    const manualResizableHtml = renderToStaticMarkup(
      h(
        ResizableTableContainer,
        null,
        h(
          Table,
          { 'aria-label': 'Manual resizable' },
          h(
            TableHeader,
            null,
            h(TableColumn, { id: 'col1', isRowHeader: true }, 'Col 1', h(TableColumnResizer))
          ),
          h(TableBody, null, h(TableRow, { id: '1' }, h(TableCell, null, 'Val 1')))
        )
      )
    )
    assert.match(manualResizableHtml, /pd-table-container/)
    assert.match(manualResizableHtml, /pd-table-resizer/)

    // Per-column resizable: true auto-wraps in ResizableTableContainer without Table resizable prop
    const perColumnResizableHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Per-column resizable',
        columns: [
          { id: 'name', header: 'Name', isRowHeader: true, resizable: true },
          { id: 'role', header: 'Role' }
        ],
        items: [
          { id: 'r1', name: 'Ada', role: 'Admin' },
          { id: 'r2', name: 'Grace', role: 'Maintainer' }
        ]
      })
    )
    assert.equal((perColumnResizableHtml.match(/pd-table-container/g) ?? []).length, 1)
    assert.equal((perColumnResizableHtml.match(/pd-table-resizer/g) ?? []).length, 1)
    // Even visual rows receive pd-table-row-even for striping parity (including virtual mode)
    assert.equal((perColumnResizableHtml.match(/pd-table-row-even/g) ?? []).length, 1)

    // Pre-wrapped ResizableTableContainer with per-column resizable does not double-wrap
    const preWrappedResizableHtml = renderToStaticMarkup(
      h(
        ResizableTableContainer,
        null,
        h(Table, {
          'aria-label': 'Pre-wrapped resizable',
          columns: [{ id: 'name', header: 'Name', isRowHeader: true, resizable: true }],
          items: [{ id: 'r1', name: 'Ada' }]
        })
      )
    )
    assert.equal((preWrappedResizableHtml.match(/pd-table-container/g) ?? []).length, 1)

    // Shorthand Table renders all rows and cells with semantic gridcell/rowheader roles
    const multiRowHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Scoped cells',
        columns: [
          { id: 'name', header: 'Name', isRowHeader: true },
          { id: 'role', header: 'Role' }
        ],
        items: [
          { id: 'row-a', name: 'Ada', role: 'Admin' },
          { id: 'row-b', name: 'Grace', role: 'Lead' }
        ]
      })
    )
    assert.match(multiRowHtml, /role="rowheader"[^>]*>Ada</)
    assert.match(multiRowHtml, /role="gridcell"[^>]*>Lead</)

    // Single selection mode with toggle behavior renders visually hidden selection column header label
    const singleSelectHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Single select',
        selectionMode: 'single',
        selectionBehavior: 'toggle',
        selectionColumnLabel: 'Select row',
        columns: [{ id: 'name', header: 'Name', isRowHeader: true }],
        items: [{ id: 'r1', name: 'Ada' }]
      })
    )
    assert.match(singleSelectHtml, /pd-table-selection-column/)
    assert.match(singleSelectHtml, /pd-table-visually-hidden[^>]*>Select row</)

    // Resizable unbordered table does not mark container as bordered, while bordered does
    const unborderedResizableHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Unbordered resizable',
        resizable: true,
        columns: [{ id: 'name', header: 'Name', isRowHeader: true }],
        items: [{ id: 'r1', name: 'Ada' }]
      })
    )
    assert.match(unborderedResizableHtml, /class="pd-table-container"/)
    assert.doesNotMatch(unborderedResizableHtml, /data-bordered=""[^>]*class="pd-table-container"|class="pd-table-container"[^>]*data-bordered=""/)

    const borderedResizableHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Bordered resizable',
        resizable: true,
        bordered: true,
        columns: [{ id: 'name', header: 'Name', isRowHeader: true }],
        items: [{ id: 'r1', name: 'Ada' }]
      })
    )
    assert.match(borderedResizableHtml, /data-bordered=""[^>]*class="pd-table-container"|class="pd-table-container"[^>]*data-bordered=""/)
  })

  it('computes deterministic Pagination ranges across boundary and ellipsis states', () => {
    const toTokens = (opts) => getPaginationRange(opts).map((item) => (
      item.type === 'page' ? item.value : '...'
    ))

    assert.deepEqual(toTokens({ page: 1, total: 1 }), [1])
    assert.deepEqual(toTokens({ page: 1, total: 5 }), [1, 2, 3, 4, 5])
    assert.deepEqual(toTokens({ page: 4, total: 7 }), [1, 2, 3, 4, 5, 6, 7])
    assert.deepEqual(toTokens({ page: 1, total: 10 }), [1, 2, 3, 4, 5, '...', 10])
    assert.deepEqual(toTokens({ page: 5, total: 10 }), [1, '...', 4, 5, 6, '...', 10])
    assert.deepEqual(toTokens({ page: 10, total: 10 }), [1, '...', 6, 7, 8, 9, 10])
    assert.deepEqual(toTokens({ page: 99, total: 10 }), [1, '...', 6, 7, 8, 9, 10])
    assert.deepEqual(toTokens({ page: -3, total: 10 }), [1, 2, 3, 4, 5, '...', 10])
    assert.deepEqual(toTokens({ page: 5, total: 10, boundaryCount: 0, siblingCount: 1 }), ['...', 4, 5, 6, '...'])
    assert.deepEqual(toTokens({ page: 1, total: 10, boundaryCount: 0, siblingCount: 1 }), [1, 2, 3, '...'])
    // Non-finite inputs (NaN / Infinity) clamp safely instead of returning [] or invalid bounds
    assert.deepEqual(toTokens({ page: 1, total: Number.NaN }), [1])
    assert.deepEqual(toTokens({ page: 1, total: Number.POSITIVE_INFINITY }), [1])
    assert.deepEqual(toTokens({ page: 5, total: 10, siblingCount: Number.NaN, boundaryCount: Number.NaN }), [1, '...', 4, 5, 6, '...', 10])
    assert.equal(clampPage(Number.NaN, Number.NaN), 1)
    assert.equal(clampPage(5, Number.POSITIVE_INFINITY), 1)
  })

  it('renders accessible Pagination in default, compact, link, disabled, and custom-icon modes', () => {
    const defaultHtml = renderToStaticMarkup(
      h(Pagination, {
        total: 10,
        page: 1,
        showFirstLast: true,
        icons: { previous: CustomSvgIcon }
      })
    )
    assert.match(defaultHtml, /<nav[^>]*aria-label="Pagination"/)
    assert.match(defaultHtml, /pd-pagination-list/)
    assert.match(defaultHtml, /aria-current="page"/)
    assert.match(defaultHtml, /data-current=""/)
    assert.match(defaultHtml, /pd-button pd-pagination-button/)
    assert.match(defaultHtml, /pd-pagination-ellipsis/)
    assert.match(defaultHtml, /aria-label="First page"[^>]*disabled=""|disabled=""[^>]*aria-label="First page"/)
    assert.match(defaultHtml, /aria-label="Previous page"[^>]*disabled=""|disabled=""[^>]*aria-label="Previous page"/)
    assert.match(defaultHtml, /data-custom-icon="component"/)

    const compactHtml = renderToStaticMarkup(
      h(Pagination, { total: 12, page: 3, variant: 'compact', size: 'md' })
    )
    assert.match(compactHtml, /data-variant="compact"/)
    assert.match(compactHtml, /data-size="md"/)
    assert.match(compactHtml, /pd-pagination-compact-status[^>]*>3 \/ 12</)

    const linkHtml = renderToStaticMarkup(
      h(Pagination, { total: 5, page: 2, getPageHref: (p) => `/items?page=${p}` })
    )
    assert.match(linkHtml, /<a[^>]*href="\/items\?page=1"/)
    assert.match(linkHtml, /<a[^>]*href="\/items\?page=3"/)
    // Current page omits href so clicking it does not re-navigate
    assert.doesNotMatch(linkHtml, /href="\/items\?page=2"/)
    assert.match(linkHtml, /<button[^>]*aria-current="page"/)

    const nanCompactHtml = renderToStaticMarkup(
      h(Pagination, { total: Number.NaN, variant: 'compact' })
    )
    assert.match(nanCompactHtml, /pd-pagination-compact-status[^>]*>1 \/ 1</)
    const infCompactHtml = renderToStaticMarkup(
      h(Pagination, { total: Number.POSITIVE_INFINITY, variant: 'compact' })
    )
    assert.match(infCompactHtml, /pd-pagination-compact-status[^>]*>1 \/ 1</)

    const disabledHtml = renderToStaticMarkup(
      h(Pagination, { total: 5, page: 2, disabled: true })
    )
    const isDisabledHtml = renderToStaticMarkup(
      h(Pagination, { total: 5, page: 2, isDisabled: true })
    )
    assert.match(disabledHtml, /data-disabled=""/)
    assert.equal(disabledHtml, isDisabledHtml)
  })

  it('renders Button, ToggleButton, and Separator with unified variant, color, and emphasis attributes', () => {
    const defaultBtnHtml = renderToStaticMarkup(h(Button, null, 'Save'))
    assert.match(defaultBtnHtml, /data-variant="solid"/)
    assert.match(defaultBtnHtml, /data-color="neutral"/)

    const ghostDangerBtnHtml = renderToStaticMarkup(
      h(Button, { variant: 'ghost', color: 'danger' }, 'Delete')
    )
    assert.match(ghostDangerBtnHtml, /data-variant="ghost"/)
    assert.match(ghostDangerBtnHtml, /data-color="danger"/)

    const defaultToggleHtml = renderToStaticMarkup(h(ToggleButton, null, 'Bold'))
    assert.match(defaultToggleHtml, /data-variant="outline"/)
    assert.match(defaultToggleHtml, /data-color="neutral"/)

    const solidPrimaryToggleHtml = renderToStaticMarkup(
      h(ToggleButton, { variant: 'solid', color: 'primary', pressed: true }, 'Active')
    )
    assert.match(solidPrimaryToggleHtml, /data-variant="solid"/)
    assert.match(solidPrimaryToggleHtml, /data-color="primary"/)
    assert.match(solidPrimaryToggleHtml, /aria-pressed="true"/)

    const sepHtml = renderToStaticMarkup(h(Separator, { emphasis: 'strong' }))
    assert.match(sepHtml, /data-emphasis="strong"/)
    assert.doesNotMatch(sepHtml, /data-tone=/)
  })

  it('renders Alert with semantic colors, variants, ARIA roles, icon/header customization, and closable state', () => {
    const infoHtml = renderToStaticMarkup(
      h(Alert, { color: 'info', title: 'Scheduled Maintenance' }, 'API writes pause at 02:00 UTC.')
    )
    assert.match(infoHtml, /role="status"/)
    assert.match(infoHtml, /data-color="info"/)
    assert.match(infoHtml, /data-variant="subtle"/)
    assert.match(infoHtml, /pd-alert-icon/)
    assert.match(infoHtml, /pd-alert-title[^>]*>Scheduled Maintenance</)
    assert.match(infoHtml, /pd-alert-description[^>]*>API writes pause at 02:00 UTC\.</)
    assert.doesNotMatch(infoHtml, /pd-alert-close/)

    const dangerHtml = renderToStaticMarkup(
      h(Alert, {
        color: 'danger',
        variant: 'solid',
        title: 'Deployment Failed',
        closable: true,
        closeLabel: 'Dismiss alert',
        icons: { danger: CustomSvgIcon }
      }, 'Rolling back to previous revision.')
    )
    assert.match(dangerHtml, /role="alert"/)
    assert.match(dangerHtml, /data-color="danger"/)
    assert.match(dangerHtml, /data-variant="solid"/)
    assert.match(dangerHtml, /data-custom-icon="component"/)
    assert.match(dangerHtml, /aria-label="Dismiss alert"/)
    assert.match(dangerHtml, /pd-alert-close/)

    const noIconCustomHeaderHtml = renderToStaticMarkup(
      h(Alert, {
        color: 'success',
        variant: 'outline',
        icon: false,
        header: h('span', { className: 'custom-hdr' }, 'Synced v2.4')
      }, 'All regions updated.')
    )
    assert.doesNotMatch(noIconCustomHeaderHtml, /pd-alert-icon/)
    assert.match(noIconCustomHeaderHtml, /pd-alert-header[^>]*><span class="custom-hdr">Synced v2\.4<\/span>/)
    assert.match(noIconCustomHeaderHtml, /data-variant="outline"/)

    const composedHtml = renderToStaticMarkup(
      h(
        Alert,
        { color: 'warning', role: 'region', 'aria-label': 'Quota alert' },
        h(AlertHeader, null, h(AlertTitle, { as: 'h3' }, 'Storage at 90%')),
        h(AlertDescription, null, 'Upgrade workspace quota soon.'),
        h(AlertActions, null, h(Button, { size: 'xs' }, 'Upgrade'))
      )
    )
    assert.match(composedHtml, /role="region"/)
    assert.match(composedHtml, /<h3[^>]*class="pd-alert-title"[^>]*>Storage at 90%<\/h3>/)
    assert.match(composedHtml, /pd-alert-actions/)

    const closedHtml = renderToStaticMarkup(
      h(Alert, { isOpen: false, title: 'Hidden' }, 'Not rendered')
    )
    assert.equal(closedHtml, '')
  })

  it('renders anchored Badge with placement aliases, dot mode, max formatting, and visibility', () => {
    assert.equal(resolveBadgePlacement('top-right'), 'top-end')
    assert.equal(resolveBadgePlacement('bottom-left'), 'bottom-start')
    assert.equal(resolveBadgePlacement('left'), 'start')
    assert.equal(resolveBadgePlacement('right'), 'end')
    assert.equal(formatBadgeContent(120, 99), '99+')
    assert.equal(formatBadgeContent(42, 99), 42)
    assert.equal(formatBadgeContent(Number.NaN, 99), null)

    // Default Badge uses solid + neutral
    const defaultBadgeHtml = renderToStaticMarkup(
      h(Badge, { content: 4 }, h(Button, { variant: 'subtle', color: 'neutral' }, 'Inbox'))
    )
    assert.match(defaultBadgeHtml, /data-color="neutral"/)
    assert.match(defaultBadgeHtml, /data-variant="solid"/)

    // Anchored counter badge on Button
    const anchoredHtml = renderToStaticMarkup(
      h(
        Badge,
        {
          content: 120,
          max: 99,
          color: 'danger',
          placement: 'top-right',
          overlap: 'circular',
          offset: [2, -2]
        },
        h(Button, { variant: 'outline', color: 'neutral' }, 'Inbox')
      )
    )
    assert.match(anchoredHtml, /pd-badge-anchor/)
    assert.match(anchoredHtml, /data-color="danger"/)
    assert.match(anchoredHtml, /data-variant="solid"/)
    assert.match(anchoredHtml, /data-placement="top-end"/)
    assert.match(anchoredHtml, /data-overlap="circular"/)
    assert.match(anchoredHtml, /--pd-badge-offset-x:2px;--pd-badge-offset-y:-2px/)
    assert.match(anchoredHtml, />99\+<\/span>/)

    // Zero auto-hide vs showZero
    const zeroHiddenHtml = renderToStaticMarkup(
      h(Badge, { content: 0, color: 'primary' }, h(Button, null, 'Messages'))
    )
    assert.match(zeroHiddenHtml, /data-invisible=""/)
    assert.match(zeroHiddenHtml, /aria-hidden="true"/)

    const zeroShownHtml = renderToStaticMarkup(
      h(Badge, { content: 0, showZero: true, color: 'primary' }, h(Button, null, 'Messages'))
    )
    assert.doesNotMatch(zeroShownHtml, /data-invisible/)
    assert.match(zeroShownHtml, />0<\/span>/)

    // Dot badge
    const anchoredDotHtml = renderToStaticMarkup(
      h(Badge, { dot: true, color: 'success', placement: 'bottom-left' }, h(Button, { icon: true }, 'N'))
    )
    assert.match(anchoredDotHtml, /pd-badge-anchor/)
    assert.match(anchoredDotHtml, /data-dot=""/)
    assert.match(anchoredDotHtml, /data-color="success"/)
    assert.match(anchoredDotHtml, /data-placement="bottom-start"/)
  })

  it('renders Disclosure and DisclosureGroup with iconPosition, panelIndent, size, DisclosureIcon slots, and context propagation', () => {
    const startIndentedHtml = renderToStaticMarkup(
      h(
        Disclosure,
        {
          id: 'd1',
          title: 'Routing',
          iconPosition: 'start',
          panelIndent: true,
          size: 'lg',
          defaultOpen: true
        },
        'Route traffic across clusters.'
      )
    )
    assert.match(startIndentedHtml, /data-size="lg"/)
    assert.match(startIndentedHtml, /data-icon-position="start"/)
    assert.match(startIndentedHtml, /data-indent="aligned"/)
    assert.match(startIndentedHtml, /pd-disclosure-chevron[\s\S]*pd-disclosure-title[^>]*>Routing</)

    const customSlotHtml = renderToStaticMarkup(
      h(
        Disclosure,
        { id: 'd2', panelIndent: 'md', defaultOpen: true },
        h(
          DisclosureHeader,
          null,
          h(DisclosureIcon, { rotate: false }, h(CustomSvgIcon, null)),
          'Workspace Files',
          h(DisclosureIcon, null, ({ open }) => (open ? '−' : '+'))
        ),
        h(DisclosurePanel, null, 'Panel body')
      )
    )
    assert.match(customSlotHtml, /data-indent="md"/)
    assert.match(customSlotHtml, /pd-disclosure-icon[^>]*data-rotate="false"|data-rotate="false"[^>]*pd-disclosure-icon/)
    assert.match(customSlotHtml, /data-custom-icon="component"[\s\S]*pd-disclosure-title[^>]*>Workspace Files<[\s\S]*pd-disclosure-icon[^>]*>−<\/span>/)
    assert.doesNotMatch(customSlotHtml, /pd-disclosure-chevron/)

    const groupHtml = renderToStaticMarkup(
      h(
        DisclosureGroup,
        {
          variant: 'grouped',
          size: 'sm',
          iconPosition: 'start',
          panelIndent: 'lg',
          defaultValue: ['one']
        },
        h(Disclosure, { id: 'one', title: 'Inherited' }, 'Body 1'),
        h(Disclosure, { id: 'two', title: 'Overridden', iconPosition: 'end', panelIndent: false }, 'Body 2')
      )
    )
    assert.match(groupHtml, /data-size="sm"/)
    assert.match(groupHtml, /data-icon-position="start"/)
    assert.match(groupHtml, /data-indent="lg"/)
    assert.match(groupHtml, /data-icon-position="end"/)
  })

  it('renders Chip with solid color semantics, sizes, radius, leading dot/icon, closable dismiss button, and disabled parity', () => {
    const defaultHtml = renderToStaticMarkup(h(Chip, null, 'Active'))
    assert.match(defaultHtml, /class="pd-chip"/)
    assert.match(defaultHtml, /data-color="neutral"/)
    assert.match(defaultHtml, /data-size="sm"/)
    assert.match(defaultHtml, /data-radius="2xs"/)
    assert.match(defaultHtml, /pd-chip-label[^>]*>Active<\/span>/)
    assert.doesNotMatch(defaultHtml, /pd-chip-close/)
    assert.doesNotMatch(defaultHtml, /data-closable/)

    const stateHtml = renderToStaticMarkup(
      h(
        Chip,
        {
          color: 'danger',
          size: 'xs',
          radius: 'full',
          dot: true,
          icon: h(CustomSvgIcon, null),
          onClose: () => {},
          closeLabel: 'Remove EOL tag'
        },
        'EOL'
      )
    )
    assert.match(stateHtml, /data-color="danger"/)
    assert.match(stateHtml, /data-size="xs"/)
    assert.match(stateHtml, /data-radius="full"/)
    assert.match(stateHtml, /data-closable=""/)
    assert.match(stateHtml, /pd-chip-dot/)
    assert.match(stateHtml, /pd-chip-icon/)
    assert.match(stateHtml, /data-custom-icon="component"/)
    assert.match(stateHtml, /pd-chip-close/)
    assert.match(stateHtml, /aria-label="Remove EOL tag"/)

    const disabledHtml = renderToStaticMarkup(
      h(Chip, { color: 'warning', disabled: true, closable: true }, 'NRND')
    )
    assert.match(disabledHtml, /data-disabled=""/)
    assert.match(disabledHtml, /aria-disabled="true"/)
    assert.doesNotMatch(disabledHtml, /<span[^>]*\sdisabled(?:=|\s|>)/)
    assert.match(disabledHtml, /<button[^>]*disabled=""/)
  })

  it('renders Panel auto-layering, header/body/footer slots, and nested PanelGroup with SSR flex layout and separator ARIA', () => {
    const nestedHtml = renderToStaticMarkup(
      h(
        Panel,
        { 'aria-label': 'Outer Panel', header: 'Root Header', padding: 'sm' },
        h(
          Panel,
          null,
          h(
            Panel,
            null,
            h(Panel, { radius: 'lg', borderWidth: 'md' }, 'Depth 3')
          )
        )
      )
    )
    assert.match(nestedHtml, /role="region"/)
    assert.match(nestedHtml, /data-layer="base"/)
    assert.match(nestedHtml, /data-layer="layer-1"/)
    assert.match(nestedHtml, /data-layer="layer-2"/)
    assert.match(nestedHtml, /data-radius="lg"/)
    assert.match(nestedHtml, /data-border-width="md"/)
    assert.match(nestedHtml, /data-divided=""[^>]*class="pd-panel-header"[^>]*>Root Header<\/div>/)
    assert.match(nestedHtml, /data-padding="sm"[^>]*class="pd-panel-body"/)

    const groupHtml = renderToStaticMarkup(
      h(
        PanelGroup,
        { orientation: 'horizontal', gap: 'xs' },
        h(
          Panel,
          { id: 'outliner', defaultSize: 25, minSize: 15, collapsible: true },
          h(PanelHeader, null, 'Outliner'),
          h(PanelBody, { padding: 'sm' }, 'Tree'),
          h(PanelFooter, null, 'Ready')
        ),
        h(PanelResizeHandle, { 'aria-label': 'Resize outliner' }),
        h(
          PanelGroup,
          { id: 'center', orientation: 'vertical', defaultSize: 75, minSize: 30 },
          h(Panel, { id: 'viewport', defaultSize: 70 }, 'Canvas'),
          h(PanelResizeHandle, { 'aria-label': 'Resize viewport' }),
          h(Panel, { id: 'inspector', defaultSize: 30 }, 'Details')
        )
      )
    )
    assert.match(groupHtml, /data-orientation="horizontal"[^>]*data-gap="xs"[^>]*class="pd-reset pd-panel-group"/)
    assert.match(groupHtml, /id="outliner"[^>]*style="flex:25 1 0px"/)
    assert.match(groupHtml, /id="center"[^>]*data-orientation="vertical"[^>]*style="flex:75 1 0px"/)
    assert.match(groupHtml, /id="viewport"[^>]*style="flex:70 1 0px"/)
    assert.match(groupHtml, /role="separator"[^>]*aria-orientation="vertical"[^>]*aria-valuenow="25"[^>]*aria-controls="outliner"/)
    assert.match(groupHtml, /role="separator"[^>]*aria-orientation="horizontal"[^>]*aria-valuenow="70"[^>]*aria-controls="viewport"/)
  })

  it('renders Calendar table headers and cells directly inside <tr> without wrapper <span> elements', () => {
    const html = renderToStaticMarkup(
      h(Calendar, {
        'aria-label': 'Release Calendar',
        defaultValue: parseDate('2026-12-13'),
        locale: 'en-US'
      })
    )
    const tableMatch = html.match(/<table[\s\S]*?<\/table>/)
    assert.ok(tableMatch, 'Expected Calendar to render a <table>')
    assert.doesNotMatch(tableMatch[0], /<span\b/, 'Calendar <table> must not wrap <th>/<td> in <span>')
    assert.match(tableMatch[0], /<thead[^>]*><tr><th\b/)
    assert.match(tableMatch[0], /<tbody[^>]*><tr><td\b/)
  })

  it('reads refs from both React 19 props.ref and React 18 own element.ref without invoking warning getters', () => {
    const react19Ref = React.createRef()
    const elWithRef = h('button', { ref: react19Ref }, 'Trigger')
    assert.equal(getElementRef(elWithRef), react19Ref)

    const elWithoutRef = h('button', null, 'No Ref')
    assert.equal(getElementRef(elWithoutRef), undefined)

    const react18Ref = React.createRef()
    const react18LikeEl = { type: 'button', props: {}, ref: react18Ref }
    assert.equal(getElementRef(react18LikeEl), react18Ref)

    let getterInvoked = false
    const getterGuardedEl = { type: 'button', props: {} }
    Object.defineProperty(getterGuardedEl, 'ref', {
      get() {
        getterInvoked = true
        return null
      }
    })
    assert.equal(getElementRef(getterGuardedEl), undefined)
    assert.equal(getterInvoked, false)
  })

  it('forwards custom triggerProps on Select trigger and emits aria-haspopup="menu" on MenuTrigger', () => {
    const selectHtml = renderToStaticMarkup(
      h(
        Select,
        {
          label: 'Runtime',
          triggerProps: { title: 'Choose runtime', 'aria-description': 'Target engine' }
        },
        h(SelectItem, { id: 'node' }, 'Node.js')
      )
    )
    assert.match(selectHtml, /title="Choose runtime"/)
    assert.match(selectHtml, /aria-description="Target engine"/)

    const menuHtml = renderToStaticMarkup(
      h(MenuTrigger, null, h(Button, null, 'Actions'))
    )
    assert.match(menuHtml, /aria-haspopup="menu"/)
  })

  it('propagates PactProvider messages and Form validationErrors across form controls', () => {
    const localizedHtml = renderToStaticMarkup(
      h(
        PactProvider,
        {
          locale: 'zh-TW',
          messages: {
            previousMonth: '上個月',
            nextMonth: '下個月',
            calendar: '行事曆',
            selectPlaceholder: '請選擇項目',
            searchPlaceholder: '搜尋關鍵字…',
            close: '關閉'
          }
        },
        h(Calendar, { defaultValue: parseDate('2026-12-13') }),
        h(Select, { label: '角色' }, h(SelectItem, { id: 'admin' }, 'Admin')),
        h(SearchField, { label: '篩選' }),
        h(Alert, { closable: true }, '提示內容')
      )
    )
    assert.match(localizedHtml, /aria-label="行事曆"/)
    assert.match(localizedHtml, /aria-label="上個月"/)
    assert.match(localizedHtml, /aria-label="下個月"/)
    assert.match(localizedHtml, /請選擇項目/)
    assert.match(localizedHtml, /placeholder="搜尋關鍵字…"/)
    assert.match(localizedHtml, /aria-label="關閉"/)

    const formHtml = renderToStaticMarkup(
      h(
        Form,
        {
          validationErrors: {
            role: 'Role is required',
            tags: 'Select at least one tag',
            due: 'Due date required',
            schedule: 'Schedule date required',
            agree: 'Confirmation required',
            plan: 'Choose a plan'
          }
        },
        h(Select, { name: 'role', label: 'Role' }, h(SelectItem, { id: 'admin' }, 'Admin')),
        h(ComboBox, { name: 'tags', label: 'Tags' }, h(ComboBoxItem, { id: 'a' }, 'Alpha')),
        h(DateField, { name: 'due', label: 'Due' }),
        h(DatePicker, { name: 'schedule', label: 'Schedule' }),
        h(CheckboxGroup, { name: 'agree', label: 'Agree' }, h(Checkbox, { value: 'yes' }, 'Yes')),
        h(RadioGroup, { name: 'plan', label: 'Plan' }, h(Radio, { value: 'pro' }, 'Pro'))
      )
    )
    assert.match(formHtml, /Role is required/)
    assert.match(formHtml, /Select at least one tag/)
    assert.match(formHtml, /Due date required/)
    assert.match(formHtml, /Schedule date required/)
    assert.match(formHtml, /Confirmation required/)
    assert.match(formHtml, /Choose a plan/)
  })
})
