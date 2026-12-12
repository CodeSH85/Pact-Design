import { useSyncExternalStore } from 'react'
import { type CoreStore } from '@pact-design/core/kernel'

const noopSubscribe = () => () => {}
const nullSnapshot = () => null

export function useCoreStore<TState extends object>(store: CoreStore<TState>): TState {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState)
}

export function useOptionalCoreStore<TState extends object>(
  store: CoreStore<TState> | null | undefined
): TState | null {
  return useSyncExternalStore(
    store ? store.subscribe : noopSubscribe,
    store ? store.getState : nullSnapshot,
    store ? store.getState : nullSnapshot
  )
}
