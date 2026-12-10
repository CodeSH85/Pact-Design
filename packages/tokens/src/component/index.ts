import { alertTokens } from './alert.ts'
import { badgeTokens } from './badge.ts'
import { buttonTokens } from './button.ts'
import { checkboxTokens } from './checkbox.ts'
import { chipTokens } from './chip.ts'
import { disclosureTokens } from './disclosure.ts'
import { fieldTokens } from './field.ts'
import { modalTokens } from './modal.ts'
import { popoverTokens } from './popover.ts'
import { radioTokens } from './radio.ts'
import { switchTokens } from './switch.ts'
import { tabTokens } from './tab.ts'
import { tableTokens } from './table.ts'
import { toastTokens } from './toast.ts'

export const componentTokens = {
  alert: alertTokens,
  badge: badgeTokens,
  button: buttonTokens,
  checkbox: checkboxTokens,
  chip: chipTokens,
  disclosure: disclosureTokens,
  field: fieldTokens,
  modal: modalTokens,
  popover: popoverTokens,
  radio: radioTokens,
  switch: switchTokens,
  tab: tabTokens,
  table: tableTokens,
  toast: toastTokens
} as const
