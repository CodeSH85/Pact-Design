import { buildPartIds } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type DialogRole = 'dialog' | 'alertdialog'

export interface DialogIds {
  dialogId: string
  titleId: string
  descriptionId: string
}

export function createDialogIds(baseId: string): DialogIds {
  const parts = buildPartIds(baseId, ['dialog', 'title', 'description'] as const)
  return {
    dialogId: parts.dialog,
    titleId: parts.title,
    descriptionId: parts.description
  }
}

export interface OverlayOpenState {
  open: boolean
}

export interface OverlayOpenCore {
  store: CoreStore<OverlayOpenState>
  setOpen: (nextOpen: boolean) => void
  toggle: () => boolean
}

export function createOverlayOpenCore(defaultOpen = false): OverlayOpenCore {
  const store = createStore<OverlayOpenState>({ open: defaultOpen })

  return {
    store,
    setOpen(nextOpen) {
      if (store.getState().open === nextOpen) return
      store.setState({ open: nextOpen })
    },
    toggle() {
      const next = !store.getState().open
      store.setState({ open: next })
      return next
    }
  }
}

export function getDialogProps(options: {
  ids: DialogIds
  role?: DialogRole
  modal?: boolean
  hasTitle?: boolean
  hasDescription?: boolean
  ariaLabel?: string
}) {
  return {
    id: options.ids.dialogId,
    role: options.role ?? ('dialog' as const),
    'aria-modal': options.modal ? ('true' as const) : undefined,
    'aria-labelledby': !options.ariaLabel && options.hasTitle ? options.ids.titleId : undefined,
    'aria-describedby': options.hasDescription ? options.ids.descriptionId : undefined,
    'aria-label': options.ariaLabel,
    tabIndex: -1
  }
}
