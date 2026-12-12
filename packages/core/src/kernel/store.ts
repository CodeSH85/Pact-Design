export type Listener = () => void

export interface CoreStore<TState extends object> {
  getState: () => TState
  subscribe: (listener: Listener) => () => void
  setState: (updater: Partial<TState> | ((prev: TState) => TState)) => void
}

export function createStore<TState extends object>(initialState: TState): CoreStore<TState> {
  let state = initialState
  const listeners = new Set<Listener>()

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setState(updater) {
      const next = typeof updater === 'function' ? updater(state) : { ...state, ...updater }
      if (Object.is(next, state)) return
      state = next
      for (const listener of listeners) {
        listener()
      }
    }
  }
}
