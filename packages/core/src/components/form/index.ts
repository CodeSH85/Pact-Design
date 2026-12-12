import { dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type FormGap = 'sm' | 'md' | 'lg'
export type FormActionsAlign = 'start' | 'center' | 'end' | 'between'
export type FormValidationErrors = Record<string, string | string[]>

export interface FormValidationState {
  externalErrors: FormValidationErrors
  clearedFields: ReadonlySet<string>
}

export interface FormValidationCore {
  store: CoreStore<FormValidationState>
  syncExternalErrors: (errors: FormValidationErrors | undefined) => void
  clearFieldError: (name: string) => void
  resetClearedFields: () => void
  getFieldErrors: (name: string | undefined) => string[]
}

export function normalizeFieldErrors(raw: string | string[] | undefined): string[] {
  if (!raw) return []
  return Array.isArray(raw) ? raw.filter(Boolean) : [raw]
}

export function createFormValidationCore(
  initialErrors: FormValidationErrors = {}
): FormValidationCore {
  const store = createStore<FormValidationState>({
    externalErrors: initialErrors,
    clearedFields: new Set()
  })

  return {
    store,
    syncExternalErrors(errors) {
      const nextErrors = errors ?? {}
      if (Object.is(store.getState().externalErrors, nextErrors)) return
      store.setState({
        externalErrors: nextErrors,
        clearedFields: new Set()
      })
    },
    clearFieldError(name) {
      const current = store.getState()
      if (current.clearedFields.has(name)) return
      const nextCleared = new Set(current.clearedFields)
      nextCleared.add(name)
      store.setState({ clearedFields: nextCleared })
    },
    resetClearedFields() {
      if (store.getState().clearedFields.size === 0) return
      store.setState({ clearedFields: new Set() })
    },
    getFieldErrors(name) {
      if (!name) return []
      const { externalErrors, clearedFields } = store.getState()
      if (clearedFields.has(name)) return []
      return normalizeFieldErrors(externalErrors[name])
    }
  }
}

export function getFormProps(options: { gap?: FormGap } = {}) {
  return dataAttrs({ gap: options.gap ?? 'md' })
}

export function getFormActionsProps(options: { align?: FormActionsAlign } = {}) {
  return dataAttrs({ align: options.align ?? 'end' })
}
