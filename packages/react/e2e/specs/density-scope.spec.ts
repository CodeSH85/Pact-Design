import { expect, test, type Page } from '@playwright/test'

interface Measure {
  button: number
  buttonXs: number
  rowHeight: string
  switchWidth: number
}

// Builds a page-level density, an optional nested scope, and measures a real .pd-button
// plus the component tokens that read the density surface.
async function measure(page: Page, rootDensity: string | null, nested: string[]): Promise<Measure> {
  return page.evaluate(({ rootDensity, nested }) => {
    if (rootDensity) document.documentElement.dataset.density = rootDensity
    else delete document.documentElement.dataset.density

    let host: HTMLElement = document.body
    const created: HTMLElement[] = []
    for (const density of nested) {
      const scope = document.createElement('div')
      scope.dataset.density = density
      host.append(scope)
      created.push(scope)
      host = scope
    }

    const button = document.createElement('button')
    button.className = 'pd-button'
    button.textContent = 'Save'
    const buttonXs = document.createElement('button')
    buttonXs.className = 'pd-button'
    buttonXs.dataset.size = 'xs'
    buttonXs.textContent = 'Save'
    const track = document.createElement('span')
    track.className = 'pd-switch-track'
    track.dataset.size = 'sm'
    host.append(button, buttonXs, track)

    const result = {
      button: button.getBoundingClientRect().height,
      buttonXs: buttonXs.getBoundingClientRect().height,
      rowHeight: getComputedStyle(button).getPropertyValue('--pd-component-table-row-height-md').trim(),
      headerHeight: getComputedStyle(button).getPropertyValue('--pd-component-table-header-height-md').trim(),
      cellPaddingX: getComputedStyle(button).getPropertyValue('--pd-component-table-cell-padding-x-md').trim(),
      itemPaddingX: getComputedStyle(button).getPropertyValue('--pd-component-popover-item-padding-x').trim(),
      switchWidth: track.getBoundingClientRect().width
    }
    button.remove()
    buttonXs.remove()
    track.remove()
    created[0]?.remove()
    return result
  }, { rootDensity, nested })
}

test.describe('[data-density] token scoping', () => {
  test('compact shrinks controls and rows, nests both ways, and keeps the 24px minimum', async({ page }) => {
    await page.goto('/?theme=light')

    const comfortable = await measure(page, null, [])
    const compact = await measure(page, null, ['compact'])

    expect(comfortable.button).toBe(32)
    expect(compact.button).toBe(28)
    expect(compact.rowHeight).not.toBe(comfortable.rowHeight)
    expect(compact.headerHeight).not.toBe(comfortable.headerHeight)
    expect(compact.cellPaddingX).not.toBe(comfortable.cellPaddingX)
    expect(compact.itemPaddingX).not.toBe(comfortable.itemPaddingX)

    // xs is already at the WCAG 2.5.8 minimum target size, so compact leaves it alone.
    expect(comfortable.buttonXs).toBe(24)
    expect(compact.buttonXs).toBe(24)

    // The switch is not part of the density surface.
    expect(compact.switchWidth).toBe(comfortable.switchWidth)

    // Nested scopes re-resolve: comfortable inside compact, and compact inside a compact page.
    expect(await measure(page, null, ['compact', 'comfortable'])).toEqual(comfortable)
    expect(await measure(page, 'compact', [])).toEqual(compact)
    expect(await measure(page, 'compact', ['comfortable'])).toEqual(comfortable)
  })
})
