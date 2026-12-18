import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Wave 5 core-powered dates, tree, virtualizer, and table', () => {
  test('Calendar navigates months and selects dates by keyboard and pointer', async({ page }) => {
    await page.goto('/?fixture=dates-tree')

    const calendar = page.getByRole('application', { name: 'Release Calendar' })
    await expect(calendar.getByRole('heading')).toContainText('December 2026')
    await expect(calendar.locator('table.pd-calendar-grid span')).toHaveCount(0)

    const day13 = calendar.getByRole('button', { name: /December 13, 2026/i })
    await day13.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('calendar-val')).toHaveText('2026-12-14')

    await calendar.getByRole('button', { name: 'Next month' }).click()
    await expect(calendar.getByRole('heading')).toContainText('January 2027')
    await calendar.getByRole('button', { name: /January 20, 2027/i }).click()
    await expect(page.getByTestId('calendar-val')).toHaveText('2027-01-20')

    await expectNoA11yViolations(page)
  })

  test('DateField edits segments via keyboard and DatePicker selects date from popover', async({ page }) => {
    await page.goto('/?fixture=dates-tree')

    const auditGroup = page.getByRole('group', { name: 'Audit Date' })
    const daySpin = auditGroup.getByRole('spinbutton', { name: 'day' })
    await daySpin.focus()
    await page.keyboard.press('ArrowUp')
    await expect(page.getByTestId('datefield-val')).toHaveText('2026-12-14')

    await auditGroup.getByRole('button', { name: 'Clear' }).click()
    await expect(page.getByTestId('datefield-val')).toHaveText('none')

    const targetGroup = page.getByRole('group', { name: 'Target Date' })
    const openBtn = targetGroup.getByRole('button', { name: 'Open calendar' })
    await openBtn.click()

    const dialog = page.getByRole('dialog', { name: 'Calendar' })
    await expect(dialog).toBeVisible()
    await expectNoA11yViolations(page)

    await dialog.getByRole('button', { name: /December 25, 2026/i }).click()
    await expect(page.getByTestId('datepicker-val')).toHaveText('2026-12-25')
    await expect(dialog).toHaveCount(0)
    await expect(openBtn).toBeFocused()
  })

  test('Tree expands/collapses via keyboard and toggles multi-selection', async({ page }) => {
    await page.goto('/?fixture=dates-tree')

    const tree = page.getByRole('tree', { name: 'Design Tokens' })
    const componentsItem = tree.getByRole('treeitem', { name: 'Components' })
    await componentsItem.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('tree-expanded')).toContainText('components')

    const buttonItem = tree.getByRole('treeitem', { name: 'Button' })
    await expect(buttonItem).toBeVisible()
    await buttonItem.click()
    await expect(page.getByTestId('tree-selected')).toHaveText('color,button-doc')

    await componentsItem.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(buttonItem).toHaveCount(0)

    await expectNoA11yViolations(page)
  })

  test('Table sorts via TanStack Table, selects rows, resizes columns, and virtualizes large datasets', async({ page }) => {
    await page.goto('/?fixture=table-virtual')

    const table = page.getByRole('grid', { name: 'Services Table', exact: true })
    const serviceHeader = table.getByRole('columnheader', { name: 'Service' })
    await serviceHeader.click()
    await expect(serviceHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(table.getByRole('rowheader').first()).toHaveText('Auth')

    await serviceHeader.click()
    await expect(serviceHeader).toHaveAttribute('aria-sort', 'descending')
    await expect(table.getByRole('rowheader').first()).toHaveText('Indexer')

    // Select all rows via header checkbox (follows current descending sort order: r3, r1, r2)
    await table.getByRole('checkbox', { name: 'Select all rows' }).click()
    await expect(page.getByTestId('table-selected')).toHaveText('r3,r1,r2')

    // Column resizer keyboard adjustment
    const resizer = table.getByRole('separator', { name: 'Resize Service column' })
    const beforeVal = Number(await resizer.getAttribute('aria-valuenow'))
    await resizer.focus()
    await page.keyboard.press('ArrowRight')
    const afterVal = Number(await resizer.getAttribute('aria-valuenow'))
    expect(afterVal).toBeGreaterThan(beforeVal)

    // Virtual table renders windowed subset of 200 rows
    const virtualTable = page.getByRole('grid', { name: 'Virtual Services Table' })
    const renderedVirtualRows = await virtualTable.getByRole('row').count()
    expect(renderedVirtualRows).toBeGreaterThan(2)
    expect(renderedVirtualRows).toBeLessThan(40)

    // Virtual listbox renders windowed subset of 200 options
    const virtualList = page.getByRole('listbox', { name: 'Virtual List' })
    const renderedOptions = await virtualList.getByRole('option').count()
    expect(renderedOptions).toBeGreaterThan(2)
    expect(renderedOptions).toBeLessThan(40)

    await expectNoA11yViolations(page)
  })
})
