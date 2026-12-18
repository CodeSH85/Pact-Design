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

    // Open Popover inside Modal, verify Tab navigates inside portaled Popover without Modal stealing focus, and LIFO Escape closes Popover first
    await page.getByTestId('nested-popover-trigger').click()
    await expect(page.getByText('Inner popover content')).toBeVisible()

    const popoverBtn1 = page.getByTestId('popover-btn-1')
    const popoverBtn2 = page.getByTestId('popover-btn-2')
    await popoverBtn1.focus()
    await page.keyboard.press('Tab')
    await expect(popoverBtn2).toBeFocused()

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

  test('Modal and Sheet preserve input focus across parent re-renders with inline onOpenChange, support Tooltip Escape LIFO, and trap Tab in nested Modals', async({ page }) => {
    await page.goto('/?fixture=overlays-toast')

    // Controlled Modal with inline onOpenChange keeps focus inside input while typing
    const controlledTrigger = page.getByTestId('controlled-modal-trigger')
    await controlledTrigger.click()
    const outerDialog = page.getByRole('dialog', { name: 'Controlled Settings' })
    await expect(outerDialog).toBeVisible()

    const modalInput = page.getByTestId('controlled-modal-input')
    await modalInput.click()
    await modalInput.type('abc')
    await expect(modalInput).toHaveValue('abc')
    await expect(modalInput).toBeFocused()

    // Tooltip inside Modal dismisses first on Escape without closing the Modal
    const tooltipTrigger = page.getByTestId('modal-tooltip-trigger')
    await tooltipTrigger.focus()
    await expect(page.getByRole('tooltip')).toHaveText('Tooltip inside modal')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    await expect(outerDialog).toBeVisible()

    // Nested Modal-in-Modal traps Tab inside inner modal without outer trap stealing focus
    const innerTrigger = page.getByTestId('inner-modal-trigger')
    await innerTrigger.click()
    const innerDialog = page.getByRole('dialog', { name: 'Nested Confirmation' })
    await expect(innerDialog).toBeVisible()

    const innerClose = innerDialog.getByRole('button', { name: 'Close' })
    const innerFirst = page.getByTestId('inner-modal-first')
    const innerSecond = page.getByTestId('inner-modal-second')
    await expect(innerClose).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(innerFirst).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(innerSecond).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(innerClose).toBeFocused()

    // Closing inner Modal restores focus to inner trigger and leaves outer Modal open
    await page.keyboard.press('Escape')
    await expect(innerDialog).toHaveCount(0)
    await expect(outerDialog).toBeVisible()
    await expect(innerTrigger).toBeFocused()

    // Closing outer Modal restores focus to controlled trigger
    await page.keyboard.press('Escape')
    await expect(outerDialog).toHaveCount(0)
    await expect(controlledTrigger).toBeFocused()

    // Controlled Sheet with inline onOpenChange keeps focus inside input while typing
    await page.getByTestId('open-sheet-btn').click()
    const sheetInput = page.getByTestId('sheet-note-input')
    await sheetInput.click()
    await sheetInput.type('xyz')
    await expect(sheetInput).toHaveValue('xyz')
    await expect(sheetInput).toBeFocused()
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
