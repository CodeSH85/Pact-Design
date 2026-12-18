import { expect, test, type Page } from '@playwright/test'

// Theme-dependent aliases declared outside the theme files: a component color token,
// a shadow composite and a color-mix() focus halo.
const PROBED_VARS = [
  '--pd-component-checkbox-bg',
  '--pd-component-table-header-bg',
  '--pd-system-elevation-md',
  '--pd-system-color-border-focus-halo'
]

type Snapshot = Record<string, string>

async function readNested(page: Page, rootTheme: string | null, nestedTheme: string): Promise<Snapshot> {
  return page.evaluate(({ rootTheme, nestedTheme, vars }) => {
    if (rootTheme) document.documentElement.dataset.theme = rootTheme
    else delete document.documentElement.dataset.theme
    const scope = document.createElement('div')
    scope.dataset.theme = nestedTheme
    const probe = document.createElement('span')
    scope.append(probe)
    document.body.append(scope)
    const style = getComputedStyle(probe)
    const out = Object.fromEntries(vars.map((name) => [name, style.getPropertyValue(name).trim()]))
    scope.remove()
    return out
  }, { rootTheme, nestedTheme, vars: PROBED_VARS })
}

async function readRoot(page: Page, rootTheme: string): Promise<Snapshot> {
  return page.evaluate(({ rootTheme, vars }) => {
    document.documentElement.dataset.theme = rootTheme
    const probe = document.createElement('span')
    document.body.append(probe)
    const style = getComputedStyle(probe)
    const out = Object.fromEntries(vars.map((name) => [name, style.getPropertyValue(name).trim()]))
    probe.remove()
    return out
  }, { rootTheme, vars: PROBED_VARS })
}

test.describe('Nested [data-theme] token scoping', () => {
  test('theme-dependent aliases re-resolve inside nested theme subtrees', async({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/?theme=light')

    const light = await readRoot(page, 'light')
    const dark = await readRoot(page, 'dark')
    for (const name of PROBED_VARS) {
      expect(light[name], `${name} should be declared`).not.toBe('')
      expect(dark[name], `${name} should differ between themes`).not.toBe(light[name])
    }

    expect(await readNested(page, 'light', 'dark')).toEqual(dark)
    expect(await readNested(page, 'dark', 'light')).toEqual(light)
    // OS prefers light: a nested "system" subtree inside a dark page must fall back to light.
    expect(await readNested(page, 'dark', 'system')).toEqual(light)

    await page.emulateMedia({ colorScheme: 'dark' })
    expect(await readNested(page, 'light', 'system')).toEqual(dark)
  })

  test('PactProvider portalContainer keeps Modal inside scoped theme/density subtree, localizes labels, and clears Select Form errors on change', async({ page }) => {
    await page.goto('/?fixture=provider-scope&theme=light')

    const scopedRoot = page.getByTestId('scoped-portal-root')
    await page.getByTestId('scoped-modal-trigger').click()

    const dialog = scopedRoot.getByRole('dialog', { name: 'Scoped Modal' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: '關閉' })).toBeVisible()

    // Compact md button inside portaled Modal inherits compact 28px control height (comfortable is 32px)
    const modalBtnHeight = await dialog.getByTestId('scoped-modal-btn').evaluate((el) => el.getBoundingClientRect().height)
    expect(modalBtnHeight).toBe(28)

    await dialog.getByRole('button', { name: '關閉' }).click()
    await expect(dialog).toHaveCount(0)

    // Form validationErrors propagate to Select and clear once an option is chosen
    await expect(scopedRoot.getByText('Role is required')).toBeVisible()
    await scopedRoot.getByRole('button', { name: /Role/i }).click()
    await scopedRoot.getByRole('option', { name: 'Admin' }).click()
    await expect(scopedRoot.getByText('Role is required')).toHaveCount(0)
  })
})
