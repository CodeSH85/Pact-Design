import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseDate } from '@internationalized/date'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Autocomplete,
  AutocompleteItem,
  Breadcrumbs,
  Button,
  Calendar,
  Checkbox,
  ComboBox,
  ComboBoxItem,
  DateField,
  DatePicker,
  Disclosure,
  FileTrigger,
  clampPage,
  getPaginationRange,
  GridLayout,
  ListBox,
  ListBoxItem,
  ListLayout,
  ModalCloseButton,
  Pagination,
  ResizableTableContainer,
  resolveVirtualLayout,
  SearchField,
  Select,
  SelectItem,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableColumnResizer,
  TableHeader,
  TableLayout,
  TableRow,
  TextField,
  Virtualizer,
  WaterfallLayout
} from '../dist/index.js'

const h = React.createElement

function CustomSvgIcon({ className }) {
  return h('svg', { className, 'data-custom-icon': 'component' })
}

describe('@pact-design/react component contracts (SSR)', () => {
  it('binds disabled and isDisabled identically across interactive controls', () => {
    const selectDisabled = renderToStaticMarkup(
      h(
        Select,
        { label: 'Role', disabled: true, defaultSelectedKey: 'admin' },
        h(SelectItem, { id: 'admin' }, 'Admin')
      )
    )
    const selectIsDisabled = renderToStaticMarkup(
      h(
        Select,
        { label: 'Role', isDisabled: true, defaultSelectedKey: 'admin' },
        h(SelectItem, { id: 'admin' }, 'Admin')
      )
    )
    assert.match(selectDisabled, /data-disabled="true"/)
    assert.match(selectDisabled, /<button[^>]*disabled=""/)
    assert.doesNotMatch(selectDisabled, /<div[^>]*\sdisabled(?:=|\s|>)/)
    assert.match(selectIsDisabled, /data-disabled="true"/)
    assert.match(selectIsDisabled, /<button[^>]*disabled=""/)

    const datePickerDisabled = renderToStaticMarkup(
      h(DatePicker, { label: 'Release', disabled: true, defaultValue: parseDate('2026-11-18') })
    )
    assert.match(datePickerDisabled, /pd-field-group[^>]*data-disabled="true"/)

    const autocompleteDisabled = renderToStaticMarkup(
      h(
        Autocomplete,
        { label: 'Search', disabled: true },
        h(AutocompleteItem, { id: 'a' }, 'Alpha')
      )
    )
    assert.match(autocompleteDisabled, /class="pd-field" data-disabled=""/)
    assert.match(autocompleteDisabled, /<input[^>]*disabled=""/)

    const fileTriggerDisabled = renderToStaticMarkup(
      h(FileTrigger, { disabled: true, label: 'Upload' })
    )
    assert.match(fileTriggerDisabled, /<button[^>]*disabled=""/)

    const buttonDisabled = renderToStaticMarkup(h(Button, { disabled: true }, 'Save'))
    assert.match(buttonDisabled, /<button[^>]*disabled=""/)

    const switchDisabled = renderToStaticMarkup(h(Switch, { disabled: true, label: 'Notify' }))
    assert.match(switchDisabled, /data-disabled="true"/)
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
        { label: 'Role', clearable: true, defaultSelectedKey: 'admin' },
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
        { label: 'Region', clearable: true, defaultSelectedKey: 'taipei' },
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
        { label: 'Region', clearable: true, defaultSelectedKey: 'taipei' },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei')
      )
    )
    assert.match(comboHtml, /pd-button pd-field-button pd-field-clear/)
    assert.match(comboHtml, /data-variant="ghost"[^>]*data-icon=""/)

    const comboDisabledHtml = renderToStaticMarkup(
      h(
        ComboBox,
        { label: 'Region', disabled: true, defaultSelectedKey: 'taipei' },
        h(ComboBoxItem, { id: 'taipei' }, 'Taipei')
      )
    )
    assert.match(comboDisabledHtml, /<button[^>]*pd-button pd-field-button[^>]*disabled=""/)

    const calendarHtml = renderToStaticMarkup(h(Calendar, { 'aria-label': 'Calendar' }))
    assert.match(calendarHtml, /pd-button pd-calendar-nav-btn/)

    const disclosureHtml = renderToStaticMarkup(h(Disclosure, { title: 'Details' }, 'Body'))
    assert.match(disclosureHtml, /pd-button pd-disclosure-trigger/)
  })

  it('resolves Virtualizer layout presets and virtualizes collections', () => {
    assert.equal(resolveVirtualLayout(), ListLayout)
    assert.equal(resolveVirtualLayout('list'), ListLayout)
    assert.equal(resolveVirtualLayout('table'), TableLayout)
    assert.equal(resolveVirtualLayout('grid'), GridLayout)
    assert.equal(resolveVirtualLayout('waterfall'), WaterfallLayout)
    assert.equal(resolveVirtualLayout(GridLayout), GridLayout)

    const virtualListHtml = renderToStaticMarkup(
      h(
        Virtualizer,
        { layout: 'list', layoutOptions: { rowSize: 32 } },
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

    // Shorthand Table scopes cell keys per row (idScope) and forwards dependencies/value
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
    assert.match(multiRowHtml, /data-key="row-a:name"/)
    assert.match(multiRowHtml, /data-key="row-b:role"/)

    // Single selection mode gives the selection column header a stable id and accessible label
    const singleSelectHtml = renderToStaticMarkup(
      h(Table, {
        'aria-label': 'Single select',
        selectionMode: 'single',
        selectionColumnLabel: 'Select row',
        columns: [{ id: 'name', header: 'Name', isRowHeader: true }],
        items: [{ id: 'r1', name: 'Ada' }]
      })
    )
    assert.match(singleSelectHtml, /data-key="__pd-selection"/)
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
})
