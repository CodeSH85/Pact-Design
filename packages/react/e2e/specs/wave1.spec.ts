import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Wave 1 core-powered React components', () => {
  test('Button handles click, keyboard activation, disabled state, and link mode', async({ page }) => {
    await page.goto('/?fixture=button')

    const actionBtn = page.getByTestId('action-btn')
    await actionBtn.click()
    await actionBtn.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(page.getByTestId('click-count')).toHaveText('3')

    const disabledBtn = page.getByTestId('disabled-btn')
    await expect(disabledBtn).toBeDisabled()
    await expect(page.getByTestId('disabled-click-count')).toHaveText('0')

    const enabledLink = page.getByTestId('link-btn')
    await expect(enabledLink).toHaveAttribute('href', '#section-target')

    const disabledLink = page.getByTestId('disabled-link-btn')
    await expect(disabledLink).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledLink).not.toHaveAttribute('href')
    await expect(disabledLink).toHaveAttribute('tabindex', '-1')

    await expectNoA11yViolations(page)
  })

  test('Separator emits semantic roles and orientation attributes', async({ page }) => {
    await page.goto('/?fixture=separator')

    await expect(page.getByTestId('sep-horizontal')).toHaveAttribute('data-orientation', 'horizontal')
    await expect(page.getByTestId('sep-vertical')).toHaveAttribute('role', 'separator')
    await expect(page.getByTestId('sep-vertical')).toHaveAttribute('aria-orientation', 'vertical')
    await expect(page.getByTestId('sep-vertical')).toHaveAttribute('data-emphasis', 'strong')
    await expect(page.getByTestId('sep-decorative')).toHaveAttribute('aria-hidden', 'true')

    await expectNoA11yViolations(page)
  })

  test('FileTrigger opens hidden input and delivers selected files', async({ page }) => {
    await page.goto('/?fixture=file-trigger')

    const fileChooserPromise = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Upload Spec' }).click()
    const fileChooser = await fileChooserPromise
    await fileChooser.setFiles([
      { name: 'tokens.json', mimeType: 'application/json', buffer: Buffer.from('{}') },
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('ok') }
    ])

    await expect(page.getByTestId('selected-files')).toHaveText('tokens.json,notes.txt')
    await expectNoA11yViolations(page)
  })

  test('Breadcrumbs sets aria-current, blocks disabled items, and fires onItemClick', async({ page }) => {
    await page.goto('/?fixture=breadcrumbs')

    const homeLink = page.getByRole('link', { name: 'Home' })
    await homeLink.click()
    await expect(page.getByTestId('breadcrumb-clicked')).toHaveText('home')

    const archivedLink = page.getByRole('link', { name: 'Archived' })
    await expect(archivedLink).toHaveAttribute('aria-disabled', 'true')
    await expect(archivedLink).not.toHaveAttribute('href')

    const currentItem = page.locator('.pd-breadcrumb-link[aria-current="page"]').first()
    await expect(currentItem).toHaveText('Button')

    await expectNoA11yViolations(page)
  })

  test('TextField, SearchField, and Form wire labels, clear focus, keyboard shortcuts, and server errors', async({ page }) => {
    await page.goto('/?fixture=fields-form')

    // Initial server error renders and links via aria-describedby
    const usernameInput = page.getByLabel('Username')
    await expect(usernameInput).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Username is already taken')).toBeVisible()

    // Typing clears server error and shows clear button
    await usernameInput.fill('pact_dev')
    await expect(page.getByText('Username is already taken')).toHaveCount(0)
    await expect(usernameInput).not.toHaveAttribute('aria-invalid', 'true')

    // Clear button clears input and restores focus to input
    await page.locator('.pd-field-clear').first().click()
    await expect(usernameInput).toHaveValue('')
    await expect(usernameInput).toBeFocused()

    // SearchField ignores Enter and Escape while IME composing
    const searchInput = page.getByLabel('Filter items')
    await searchInput.focus()
    await searchInput.evaluate((el) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }))
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }))
    })
    await expect(page.getByTestId('submitted-query')).toHaveText('')
    await expect(searchInput).toHaveValue('initial')

    // SearchField Enter submits and Escape clears
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('submitted-query')).toHaveText('initial')

    await page.keyboard.press('Escape')
    await expect(searchInput).toHaveValue('')
    await expect(page.getByTestId('cleared-count')).toHaveText('2')

    // Re-trigger server error and submit form
    await page.getByRole('button', { name: 'Trigger Server Error' }).click()
    await expect(page.getByText('Server rejected handle')).toBeVisible()
    await page.getByRole('button', { name: 'Submit Form' }).click()
    await expect(page.getByTestId('form-submitted')).toHaveText('yes')

    await expectNoA11yViolations(page)
  })

  test('Disclosure and DisclosureGroup handle standalone, single-open, multiple, disabled, and keyboard toggling', async({ page }) => {
    await page.goto('/?fixture=disclosure')

    // Standalone controlled disclosure
    const standaloneBtn = page.getByRole('button', { name: 'Standalone Section' })
    await expect(standaloneBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByText('Standalone content body')).toBeHidden()
    await standaloneBtn.focus()
    await page.keyboard.press('Space')
    await expect(standaloneBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Standalone content body')).toBeVisible()

    // Single-open accordion collapses first when second opens
    const firstBtn = page.getByRole('button', { name: 'First Item' })
    const secondBtn = page.getByRole('button', { name: 'Second Item' })
    const disabledBtn = page.getByRole('button', { name: 'Disabled Item' })
    await expect(firstBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(disabledBtn).toBeDisabled()
    await secondBtn.click()
    await expect(firstBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(secondBtn).toHaveAttribute('aria-expanded', 'true')

    // Multiple group allows simultaneous open panels
    const m1 = page.getByRole('button', { name: 'Multi One' })
    const m2 = page.getByRole('button', { name: 'Multi Two' })
    await expect(m1).toHaveAttribute('aria-expanded', 'true')
    await m2.click()
    await expect(m1).toHaveAttribute('aria-expanded', 'true')
    await expect(m2).toHaveAttribute('aria-expanded', 'true')

    await expectNoA11yViolations(page)
  })

  test('core-powered Button interoperates with unmigrated Wave 2-3 Modal, Popover, and Tooltip triggers', async({ page }) => {
    await page.goto('/?fixture=overlay-interop')

    // Modal open and Escape close
    await page.getByTestId('modal-trigger').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText('Modal body text')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Popover open and Escape close
    await page.getByTestId('popover-trigger').click()
    await expect(page.getByText('Popover body text')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByText('Popover body text')).toHaveCount(0)

    // Tooltip focus trigger
    await page.getByTestId('tooltip-trigger').focus()
    await expect(page.getByRole('tooltip')).toHaveText('Tooltip text')
  })
})
