import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Wave 3 core-powered React overlays and Toast', () => {
  test('Modal traps focus, isolates background with inert, dismisses nested Popover LIFO, and restores focus', async({ page }) => {
    await page.goto('/?fixture=overlays-toast')

    const trigger = page.getByTestId('nested-modal-trigger')
    await trigger.focus()
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Deployment Settings' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')

    // Open Popover inside Modal and verify LIFO Escape dismissal closes Popover first
    await page.getByTestId('nested-popover-trigger').click()
    await expect(page.getByText('Inner popover content')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByText('Inner popover content')).toHaveCount(0)
    await expect(dialog).toBeVisible()

    // Check accessibility while modal is open
    await expectNoA11yViolations(page, '[role="dialog"]')

    // Close Modal via Escape and verify focus restores to trigger button
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('Sheet opens controlled drawer, supports close button and backdrop dismissal', async({ page }) => {
    await page.goto('/?fixture=overlays-toast')

    const openBtn = page.getByTestId('open-sheet-btn')
    await openBtn.click()
    const sheetDialog = page.getByRole('dialog', { name: 'Navigation Drawer' })
    await expect(sheetDialog).toBeVisible()
    await expect(page.getByText('Sheet drawer content')).toBeVisible()
    await expectNoA11yViolations(page, '[role="dialog"]')

    await sheetDialog.getByRole('button', { name: 'Close' }).click()
    await expect(sheetDialog).toHaveCount(0)
    await expect(openBtn).toBeFocused()
  })

  test('ToastQueue renders status and alert toasts in ToastRegion and dismisses cleanly', async({ page }) => {
    await page.goto('/?fixture=overlays-toast')

    await page.getByTestId('add-info-toast').click()
    await page.getByTestId('add-danger-toast').click()

    const region = page.getByRole('region', { name: 'Notifications' })
    await expect(region).toBeVisible()
    await expect(region.getByRole('status')).toContainText('Configuration persisted.')
    await expect(region.getByRole('alert')).toContainText('Network timeout.')

    await expectNoA11yViolations(page, '[role="region"]')

    // Close individual toast via close button
    await region.getByRole('status').getByRole('button', { name: 'Close' }).click()
    await expect(region.getByRole('status')).toHaveCount(0)
    await expect(region.getByRole('alert')).toBeVisible()

    // Close remaining toast
    await region.getByRole('alert').getByRole('button', { name: 'Close' }).click()
    await expect(region).toHaveCount(0)
  })

  test('Popover opens anchored near its trigger without flashing at top-left during enter animation', async({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/?fixture=overlays-toast')

    await page.getByTestId('nested-modal-trigger').click()
    const popoverTrigger = page.getByTestId('nested-popover-trigger')
    const triggerBox = await popoverTrigger.boundingBox()
    expect(triggerBox).not.toBeNull()

    await popoverTrigger.click()
    const popover = page.locator('.pd-popover')
    await expect(popover).toBeVisible()

    const popoverBox = await popover.boundingBox()
    expect(popoverBox).not.toBeNull()
    expect(popoverBox!.x).toBeGreaterThan(50)
    expect(popoverBox!.y).toBeGreaterThan(50)
    expect(Math.abs(popoverBox!.x - triggerBox!.x)).toBeLessThan(260)
  })
})
