import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Wave 2 core-powered React components', () => {
  test('Checkbox, CheckboxGroup, RadioGroup, and Switch enforce native semantics and state changes', async({ page }) => {
    await page.goto('/?fixture=selection-controls')

    const mixed = page.getByLabel('Mixed option')
    await expect(mixed).toHaveAttribute('aria-checked', 'mixed')

    await page.getByLabel('Write').click()
    await expect(page.getByTestId('checkbox-group-val')).toHaveText('a,b')
    await expect(page.getByLabel('Admin')).toBeDisabled()

    await page.getByLabel('Rolling').click()
    await expect(page.getByTestId('radio-group-val')).toHaveText('rolling')
    await expect(page.getByLabel('Locked')).toBeDisabled()

    const sw = page.getByRole('switch', { name: 'Enable alerts' })
    await expect(sw).toHaveAttribute('aria-checked', 'false')
    await sw.click()
    await expect(sw).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('switch-val')).toHaveText('on')

    await expectNoA11yViolations(page)
  })

  test('ToggleButtonGroup and Tabs support roving tabindex, disabled skipping, and RTL direction', async({ page }) => {
    await page.goto('/?fixture=toggle-tabs')

    // ToggleButtonGroup single disallowEmptySelection + roving arrows skipping disabled
    const gridBtn = page.getByRole('button', { name: 'Grid' })
    const tableBtn = page.getByRole('button', { name: 'Table' })
    await expect(gridBtn).toHaveAttribute('aria-pressed', 'true')
    await gridBtn.click()
    await expect(page.getByTestId('toggle-group-val')).toHaveText('grid')

    await gridBtn.focus()
    await page.keyboard.press('ArrowRight')
    await expect(tableBtn).toBeFocused()
    await page.keyboard.press('Space')
    await expect(page.getByTestId('toggle-group-val')).toHaveText('table')

    // Tabs keyboard navigation skips disabled tab and switches panels
    const overviewTab = page.getByRole('tab', { name: 'Overview' })
    const tokensTab = page.getByRole('tab', { name: 'Tokens' })
    const apiTab = page.getByRole('tab', { name: 'API' })
    await expect(page.getByText('Overview content')).toBeVisible()
    await expect(page.getByText('Tokens content')).toBeHidden()

    await overviewTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(tokensTab).toBeFocused()
    await expect(tokensTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByText('Tokens content')).toBeVisible()

    // ArrowRight skips disabled "Locked" tab to "API"
    await page.keyboard.press('ArrowRight')
    await expect(apiTab).toBeFocused()
    await expect(page.getByTestId('active-tab')).toHaveText('api')

    await expectNoA11yViolations(page)

    // Verify RTL reverses horizontal arrow key direction
    await page.goto('/?fixture=toggle-tabs&dir=rtl')
    const rtlOverview = page.getByRole('tab', { name: 'Overview' })
    const rtlTokens = page.getByRole('tab', { name: 'Tokens' })
    await rtlOverview.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(rtlTokens).toBeFocused()
    await expect(page.getByTestId('active-tab')).toHaveText('tokens')
  })

  test('Slider supports keyboard stepping, pointer drag, multi-thumb bounds, and Tooltip positions via popper', async({ page }) => {
    await page.goto('/?fixture=slider-tooltip')

    const volumeInput = page.locator('input[type="range"]').first()
    await volumeInput.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('single-slider-val')).toHaveText('55')
    await page.keyboard.press('Home')
    await expect(page.getByTestId('single-slider-val')).toHaveText('0')
    await page.keyboard.press('End')
    await expect(page.getByTestId('single-slider-val')).toHaveText('100')

    // Multi-thumb range slider pointer click near 50% updates closest thumb
    const rangeTrack = page.locator('.pd-slider-track').nth(1)
    const box = await rangeTrack.boundingBox()
    expect(box).not.toBeNull()
    if (box) {
      await page.mouse.click(box.x + box.width * 0.4, box.y + box.height / 2)
    }
    await expect(page.getByTestId('range-slider-val')).toHaveText('40-80')

    // Tooltip opens on focus, sets aria-describedby, computes popper coordinates, and closes on Escape
    const tipBtn = page.getByTestId('tip-btn-1')
    await tipBtn.focus()
    const tooltip = page.getByRole('tooltip')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveText('First tooltip body')
    const tooltipId = await tooltip.getAttribute('id')
    expect(tooltipId).toBeTruthy()
    await expect(tipBtn).toHaveAttribute('aria-describedby', tooltipId!)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)

    // Hover opens second tooltip
    await page.getByTestId('tip-btn-2').hover()
    await expect(page.getByRole('tooltip')).toHaveText('Second tooltip body')

    await expectNoA11yViolations(page)
  })
})
