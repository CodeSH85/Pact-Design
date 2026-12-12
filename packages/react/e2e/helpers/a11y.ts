import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export async function expectNoA11yViolations(page: Page, include = 'main'): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include(include)
    .analyze()

  expect(results.violations).toEqual([])
}
