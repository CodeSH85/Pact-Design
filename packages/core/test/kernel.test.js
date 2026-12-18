import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildPartIds,
  composeHandlers,
  createIdFactory,
  createLayerStack,
  createStore,
  dataAttrs,
  getNextRovingIndex,
  mergeAriaIds,
  normalizeFloatingPlacement
} from '../dist/kernel/index.js'

describe('@pact-design/core kernel', () => {
  it('manages state transitions and subscriptions in createStore', () => {
    const store = createStore({ count: 0, label: 'a' })
    const snapshots = []
    const unsubscribe = store.subscribe(() => {
      snapshots.push(store.getState())
    })

    store.setState({ count: 1 })
    store.setState((prev) => ({ ...prev, label: 'b' }))
    store.setState((prev) => prev)
    unsubscribe()
    store.setState({ count: 2 })

    assert.deepEqual(snapshots, [
      { count: 1, label: 'a' },
      { count: 1, label: 'b' }
    ])
    assert.deepEqual(store.getState(), { count: 2, label: 'b' })
  })

  it('serializes data-* attributes and merges unique ARIA IDs', () => {
    assert.deepEqual(
      dataAttrs({ size: 'md', icon: true, disabled: false, empty: undefined, 'data-variant': 'solid' }),
      { 'data-size': 'md', 'data-icon': '', 'data-variant': 'solid' }
    )
    assert.equal(mergeAriaIds('a', 'b a', undefined, false, 'c'), 'a b c')
    assert.equal(mergeAriaIds(undefined, null, ''), undefined)
    assert.deepEqual(buildPartIds('field-1', ['input', 'label']), {
      input: 'field-1-input',
      label: 'field-1-label'
    })

    const nextId = createIdFactory('pd')
    assert.equal(nextId(), 'pd-1')
    assert.equal(nextId(), 'pd-2')
  })

  it('composes handlers and respects defaultPrevented', () => {
    const calls = []
    const composed = composeHandlers(
      (ev) => {
        calls.push('external')
        if (ev.shouldPrevent) ev.defaultPrevented = true
      },
      () => calls.push('internal')
    )

    composed({ defaultPrevented: false, shouldPrevent: false })
    composed({ defaultPrevented: false, shouldPrevent: true })
    assert.deepEqual(calls, ['external', 'internal', 'external'])
  })

  it('computes roving indices with LTR/RTL direction, disabled skipping, and looping', () => {
    const disabled = (idx) => idx === 1
    assert.equal(
      getNextRovingIndex({ currentIndex: 0, count: 4, key: 'ArrowRight', orientation: 'horizontal', dir: 'ltr', loop: true, isDisabled: disabled }),
      2
    )
    assert.equal(
      getNextRovingIndex({ currentIndex: 0, count: 4, key: 'ArrowRight', orientation: 'horizontal', dir: 'rtl', loop: true, isDisabled: disabled }),
      3
    )
    assert.equal(
      getNextRovingIndex({ currentIndex: 3, count: 4, key: 'ArrowRight', orientation: 'horizontal', dir: 'ltr', loop: false }),
      null
    )
    assert.equal(
      getNextRovingIndex({ currentIndex: 2, count: 4, key: 'Home', orientation: 'horizontal', dir: 'ltr', loop: false, isDisabled: (i) => i === 0 }),
      1
    )
    assert.equal(
      getNextRovingIndex({ currentIndex: 0, count: 4, key: 'End', orientation: 'vertical', dir: 'ltr', loop: false, isDisabled: (i) => i === 3 }),
      2
    )
  })

  it('tracks nested dismissable layers and top-most dismissal', () => {
    const stack = createLayerStack()
    const events = []
    const removeModal = stack.push({
      id: 'modal',
      onDismiss: (reason) => events.push(`modal:${reason}`),
      contains: (target) => target === 'modal-node'
    })
    const removePopover = stack.push({
      id: 'popover',
      onDismiss: (reason) => events.push(`popover:${reason}`),
      contains: (target) => target === 'popover-node'
    })

    assert.equal(stack.size(), 2)
    assert.equal(stack.top()?.id, 'popover')
    assert.equal(stack.contains('modal-node'), true)
    assert.equal(stack.contains('popover-node'), true)
    assert.equal(stack.contains('outside'), false)
    assert.equal(stack.handlePointerDown('popover-node'), false)
    assert.equal(stack.handlePointerDown('outside'), true)

    // Escape-only layer (e.g. Tooltip) dismisses first on Escape without blocking pointer-outside for lower layers
    const removeTooltip = stack.push({
      id: 'tooltip',
      dismissOnPointerOutside: false,
      onDismiss: (reason) => events.push(`tooltip:${reason}`)
    })
    assert.equal(stack.handlePointerDown('outside'), true)
    assert.equal(stack.dismissTop('escape'), true)
    removeTooltip()

    assert.equal(stack.dismissTop('escape'), true)

    removePopover()
    assert.equal(stack.top()?.id, 'modal')
    assert.equal(stack.handlePointerDown('modal-node'), false)
    assert.equal(stack.dismissTop('escape'), true)
    removeModal()
    assert.equal(stack.size(), 0)

    assert.deepEqual(events, [
      'popover:pointer-outside',
      'popover:pointer-outside',
      'tooltip:escape',
      'popover:escape',
      'modal:escape'
    ])
  })

  it('resolves logical start/end floating placements according to LTR/RTL direction', () => {
    assert.equal(normalizeFloatingPlacement('start', 'ltr'), 'left')
    assert.equal(normalizeFloatingPlacement('end', 'ltr'), 'right')
    assert.equal(normalizeFloatingPlacement('start', 'rtl'), 'right')
    assert.equal(normalizeFloatingPlacement('end', 'rtl'), 'left')
    assert.equal(normalizeFloatingPlacement('bottom start', 'rtl'), 'bottom-start')
  })
})
