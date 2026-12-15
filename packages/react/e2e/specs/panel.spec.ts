import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Panel, PanelGroup, and PanelResizeHandle', () => {
  test('renders auto-layered nested panels and passes axe-core in Light and Dark themes', async({ page }) => {
    await page.goto('/?fixture=panel&theme=light')

    await expect(page.getByTestId('pane-top')).toHaveAttribute('data-layer', 'base')
    await expect(page.getByTestId('nested-layer-1')).toHaveAttribute('data-layer', 'layer-1')
    await expect(page.getByTestId('nested-layer-2')).toHaveAttribute('data-layer', 'layer-2')
    await expect(page.getByTestId('nested-layer-3')).toHaveAttribute('data-layer', 'layer-1')

    // Verify transparent header background
    const headerBg = await page.evaluate(() => {
      const header = document.querySelector('[data-testid="pane-top"] .pd-panel-header')!
      return getComputedStyle(header).backgroundColor
    })
    expect(headerBg).toBe('rgba(0, 0, 0, 0)')

    await expectNoA11yViolations(page)

    await page.goto('/?fixture=panel&theme=dark')
    await expectNoA11yViolations(page)
  })

  test('resizes horizontal and nested vertical panels by pointer drag, cascades bounds, and resets on double-click', async({ page }) => {
    await page.goto('/?fixture=panel')

    const leftPane = page.getByTestId('pane-left')
    const hHandle = page.getByTestId('handle-h-0')
    const initialLeftBox = (await leftPane.boundingBox())!
    const hBox = (await hHandle.boundingBox())!

    // Drag first horizontal handle right by +120px
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(hBox.x + hBox.width / 2 + 120, hBox.y + hBox.height / 2, { steps: 6 })
    await page.mouse.up()

    const resizedLeftBox = (await leftPane.boundingBox())!
    expect(resizedLeftBox.width).toBeGreaterThan(initialLeftBox.width + 90)
    await expect(hHandle).toHaveAttribute('aria-valuenow', /4[0-2]|3[8-9]/)

    // Double-click handle resets pair back to default 25 / 55 / 20
    await hHandle.dblclick()
    await expect(page.getByTestId('panel-h-layout')).toHaveText('25,55,20')

    // Drag nested vertical handle down by +60px
    const topPane = page.getByTestId('pane-top')
    const vHandle = page.getByTestId('handle-v-0')
    const initialTopBox = (await topPane.boundingBox())!
    const vBox = (await vHandle.boundingBox())!

    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(vBox.x + vBox.width / 2, vBox.y + vBox.height / 2 + 60, { steps: 6 })
    await page.mouse.up()

    const resizedTopBox = (await topPane.boundingBox())!
    expect(resizedTopBox.height).toBeGreaterThan(initialTopBox.height + 40)
    // Horizontal layout remains untouched
    await expect(page.getByTestId('panel-h-layout')).toHaveText('25,55,20')
  })

  test('supports keyboard resizing, Enter collapse/expand toggle, and RTL arrow inversion', async({ page }) => {
    await page.goto('/?fixture=panel')

    const hHandle = page.getByTestId('handle-h-0')
    const leftPane = page.getByTestId('pane-left')

    await hHandle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('30,50,20')

    await page.keyboard.press('Shift+ArrowRight')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('40,40,20')

    // Enter toggles collapsible leading panel closed and restores previous size on second Enter
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('panel-collapsed')).toHaveText('collapsed')
    await expect(leftPane).toHaveAttribute('data-collapsed', 'hidden')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('0,80,20')

    await page.keyboard.press('Enter')
    await expect(page.getByTestId('panel-collapsed')).toHaveText('expanded')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('40,40,20')

    // RTL mode inverts ArrowLeft / ArrowRight on horizontal split
    await page.goto('/?fixture=panel&dir=rtl')
    const rtlHandle = page.getByTestId('handle-h-0')
    await rtlHandle.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('30,50,20')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('panel-h-layout')).toHaveText('25,55,20')
  })

  test('does not throw when a collapsible panel unmounts mid-drag inside onCollapseChange', async({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/?fixture=panel')

    const handle = page.getByTestId('unmount-handle')
    const box = (await handle.boundingBox())!

    // Drag well past collapse threshold and continue moving after unmount
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x - 240, box.y + box.height / 2, { steps: 12 })
    await page.mouse.move(box.x - 280, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()

    await expect(page.getByTestId('unmount-pane-left')).toHaveCount(0)
    await expect(page.getByTestId('unmount-pane-main')).toBeVisible()
    expect(errors).toEqual([])
  })
})
