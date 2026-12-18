import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from '../helpers/a11y.ts'

test.describe('Wave 4 core-powered React collections and pickers', () => {
  test('ListBox supports single/multiple selection, skips disabled options, and navigates by keyboard and typeahead', async({ page }) => {
    await page.goto('/?fixture=listbox-menu')

    const singleList = page.getByRole('listbox', { name: 'Single List' })
    const apple = singleList.getByRole('option', { name: 'Apple' })
    await apple.focus()
    await page.keyboard.press('ArrowDown')
    // Banana is disabled, so focus should skip to Cherry
    const cherry = singleList.getByRole('option', { name: 'Cherry' })
    await expect(cherry).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('single-listbox-val')).toHaveText('cherry')

    // Typeahead jump to Mango
    await page.keyboard.type('m')
    const mango = singleList.getByRole('option', { name: 'Mango' })
    await expect(mango).toBeFocused()

    // Multi-select listbox toggles items independently
    const multiList = page.getByRole('listbox', { name: 'Multi List' })
    await multiList.getByRole('option', { name: 'Beta' }).click()
    await expect(page.getByTestId('multi-listbox-val')).toHaveText('alpha,beta')
    await multiList.getByRole('option', { name: 'Alpha' }).click()
    await expect(page.getByTestId('multi-listbox-val')).toHaveText('beta')

    await expectNoA11yViolations(page)
  })

  test('Menu opens on click without highlighting first item, supports keyboard open/navigation, radio selection, and restores focus on Escape', async({ page }) => {
    await page.goto('/?fixture=listbox-menu')

    const trigger = page.getByTestId('menu-trigger')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await trigger.click()

    const menu = page.getByRole('menu', { name: 'Row Actions' })
    await expect(menu).toBeVisible()
    await expect(menu.locator('[data-focused]')).toHaveCount(0)
    await expectNoA11yViolations(page)

    // First ArrowDown focuses Edit; second ArrowDown skips Disabled Action and focuses Delete
    await page.keyboard.press('ArrowDown')
    await expect(menu.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('menu-action-val')).toHaveText('delete')
    await expect(menu).toHaveCount(0)
    await expect(trigger).toBeFocused()

    // Keyboard open via Enter and ArrowDown both focus the first enabled item immediately
    await page.keyboard.press('Enter')
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    await expect(trigger).toBeFocused()

    // Open sort menu, verify Escape closes and restores focus, then select Date radio item
    const sortTrigger = page.getByTestId('sort-menu-trigger')
    await sortTrigger.click()
    const sortMenu = page.getByRole('menu', { name: 'Sort Options' })
    await expect(sortMenu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sortMenu).toHaveCount(0)
    await expect(sortTrigger).toBeFocused()

    await sortTrigger.click()
    await sortMenu.getByRole('menuitemradio', { name: 'Date' }).click()
    await expect(page.getByTestId('menu-sort-val')).toHaveText('date')
    await expect(sortMenu).toHaveCount(0)
    await expect(sortTrigger).toBeFocused()
  })

  test('Select supports single selection with clear button, keyboard selection, and multiple tags', async({ page }) => {
    await page.goto('/?fixture=select-combobox')

    const frameworkBtn = page.getByRole('button', { name: /Framework/i })
    await frameworkBtn.click()
    const listbox = page.getByRole('listbox', { name: 'Framework' })
    await expect(listbox).toBeVisible()
    await expect(listbox).toBeFocused()
    await expectNoA11yViolations(page)

    // Keyboard navigation from selected React -> Vue -> skips disabled Svelte -> Solid -> back to Vue
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: 'Vue' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: 'Solid' })).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(listbox.getByRole('option', { name: 'Vue' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('select-single-val')).toHaveText('vue')
    await expect(listbox).toHaveCount(0)
    await expect(frameworkBtn).toBeFocused()

    // Keyboard open via ArrowDown focuses selected Vue, ArrowDown skips Svelte to Solid
    await frameworkBtn.press('ArrowDown')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option', { name: 'Vue' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: 'Solid' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('select-single-val')).toHaveText('solid')
    await expect(listbox).toHaveCount(0)
    await expect(frameworkBtn).toBeFocused()

    // Clear single Select via clear button
    await page.getByRole('button', { name: 'Clear' }).first().click()
    await expect(page.getByTestId('select-single-val')).toHaveText('none')

    // Multi-select Select toggles tags without closing
    const regionsBtn = page.getByRole('button', { name: /Regions/i })
    await regionsBtn.click()
    const multiListbox = page.getByRole('listbox', { name: 'Regions' })
    await multiListbox.getByRole('option', { name: 'EU West' }).click()
    await expect(page.getByTestId('select-multi-val')).toHaveText('us,eu')
    await page.keyboard.press('Escape')
    await expect(multiListbox).toHaveCount(0)
  })

  test('ComboBox filters options with virtual focus, selects via Enter, and removes tags via Backspace', async({ page }) => {
    await page.goto('/?fixture=select-combobox')

    const singleInput = page.getByRole('combobox', { name: 'Component Picker' })
    await singleInput.click()
    await singleInput.fill('dia')

    const listbox = page.getByRole('listbox', { name: 'Component Picker' })
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveCount(1)
    await expectNoA11yViolations(page)

    await singleInput.press('ArrowDown')
    await expect(singleInput).toHaveAttribute('aria-activedescendant', /.+/)
    await singleInput.press('Enter')
    await expect(page.getByTestId('combobox-single-val')).toHaveText('dialog')

    // Multi-select ComboBox Backspace removes last tag
    const multiInput = page.getByRole('combobox', { name: 'Tags Picker' })
    await multiInput.click()
    await multiInput.press('Backspace')
    await expect(page.getByTestId('combobox-multi-val')).toHaveText('ui')
  })

  test('Autocomplete filters ListBox options and executes action on Enter', async({ page }) => {
    await page.goto('/?fixture=select-combobox')

    const filterInput = page.getByRole('combobox', { name: 'Command filter' })
    await filterInput.click()
    await filterInput.fill('roll')

    const list = page.getByRole('listbox', { name: 'Commands' })
    await expect(list.getByRole('option')).toHaveCount(1)
    await expect(list.getByRole('option', { name: 'Rollback Release' })).toBeVisible()

    await filterInput.press('ArrowDown')
    await filterInput.press('Enter')
    await expect(page.getByTestId('autocomplete-action')).toHaveText('rollback')

    await expectNoA11yViolations(page)
  })
})
