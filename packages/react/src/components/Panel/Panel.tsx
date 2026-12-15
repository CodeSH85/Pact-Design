import {
  Children,
  Fragment,
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  getPanelBodyProps,
  getPanelFooterProps,
  getPanelHeaderProps,
  getPanelProps,
  isPanelCollapsed,
  resolvePanelLayer,
  type PanelBorderWidth,
  type PanelLayer,
  type PanelLayerOption,
  type PanelPadding,
  type PanelRadius
} from '@pact-design/core/panel'
import {
  PANEL_PANE_MARKER,
  PANEL_SLOT_MARKER,
  PanelContentContext,
  PanelGroupContext,
  PanelLayerContext,
  PanelPaneSlotContext
} from './PanelContext.ts'

export type {
  PanelBorderWidth,
  PanelLayer,
  PanelLayerOption,
  PanelPadding,
  PanelRadius
}

export interface PanelHeaderProps extends HTMLAttributes<HTMLDivElement> {
  divided?: boolean
  children?: ReactNode
}

export const PanelHeader = forwardRef<HTMLDivElement, PanelHeaderProps>(
  function PanelHeader({ divided = true, className, children, ...props }, ref) {
    const headerProps = getPanelHeaderProps({ divided })

    return (
      <div
        ref={ref}
        {...headerProps}
        className={clsx('pd-panel-header', className)}
        {...props}
      >
        {children}
      </div>
    )
  }
)
;(PanelHeader as unknown as Record<symbol, boolean>)[PANEL_SLOT_MARKER] = true

export interface PanelBodyProps extends HTMLAttributes<HTMLDivElement> {
  padding?: PanelPadding
  children?: ReactNode
}

export const PanelBody = forwardRef<HTMLDivElement, PanelBodyProps>(
  function PanelBody({ padding, className, children, ...props }, ref) {
    const panelContent = useContext(PanelContentContext)
    const resolvedPadding = padding ?? panelContent.padding
    const bodyProps = getPanelBodyProps({ padding: resolvedPadding })

    return (
      <div
        ref={ref}
        {...bodyProps}
        className={clsx('pd-panel-body', className)}
        {...props}
      >
        {children}
      </div>
    )
  }
)
;(PanelBody as unknown as Record<symbol, boolean>)[PANEL_SLOT_MARKER] = true

export interface PanelFooterProps extends HTMLAttributes<HTMLDivElement> {
  divided?: boolean
  children?: ReactNode
}

export const PanelFooter = forwardRef<HTMLDivElement, PanelFooterProps>(
  function PanelFooter({ divided = true, className, children, ...props }, ref) {
    const footerProps = getPanelFooterProps({ divided })

    return (
      <div
        ref={ref}
        {...footerProps}
        className={clsx('pd-panel-footer', className)}
        {...props}
      >
        {children}
      </div>
    )
  }
)
;(PanelFooter as unknown as Record<symbol, boolean>)[PANEL_SLOT_MARKER] = true

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  layer?: PanelLayerOption
  radius?: PanelRadius
  borderWidth?: PanelBorderWidth
  padding?: PanelPadding
  header?: ReactNode
  defaultSize?: number
  minSize?: number
  maxSize?: number
  collapsible?: boolean
  collapsedSize?: number
  onResize?: (size: number) => void
  onCollapseChange?: (collapsed: boolean) => void
  children?: ReactNode
}

function hasPanelSlotChildren(children: ReactNode): boolean {
  let found = false
  Children.forEach(children, (child) => {
    if (found || !isValidElement(child)) return
    if (child.type === Fragment) {
      if (hasPanelSlotChildren((child.props as { children?: ReactNode }).children)) {
        found = true
      }
      return
    }
    const marker = (child.type as unknown as Record<symbol, boolean> | undefined)?.[PANEL_SLOT_MARKER]
    if (marker) {
      found = true
    }
  })
  return found
}

function hasPanelBodyChild(children: ReactNode): boolean {
  let found = false
  Children.forEach(children, (child) => {
    if (found || !isValidElement(child)) return
    if (child.type === Fragment) {
      if (hasPanelBodyChild((child.props as { children?: ReactNode }).children)) {
        found = true
      }
      return
    }
    if (child.type === PanelBody) {
      found = true
    }
  })
  return found
}

export const Panel = forwardRef<HTMLDivElement, PanelProps>(function Panel(
  {
    id,
    layer = 'auto',
    radius = 'sm',
    borderWidth = 'sm',
    padding = 'none',
    header,
    defaultSize: _defaultSize,
    minSize: _minSize,
    maxSize: _maxSize,
    collapsible: _collapsible,
    collapsedSize: _collapsedSize,
    onResize,
    onCollapseChange,
    className,
    style,
    children,
    ...props
  },
  ref
) {
  const parentLayerCtx = useContext(PanelLayerContext)
  const groupCtx = useContext(PanelGroupContext)
  const paneSlot = useContext(PanelPaneSlotContext)

  const resolvedLayer = resolvePanelLayer(layer, parentLayerCtx.layer)

  const isGrouped = Boolean(groupCtx && paneSlot !== null)
  const paneSize = isGrouped ? groupCtx!.sizes[paneSlot!.index] : undefined
  const paneConstraints = isGrouped ? groupCtx!.constraints[paneSlot!.index] : undefined
  const collapsed = paneSize !== undefined && paneConstraints
    ? isPanelCollapsed(paneSize, paneConstraints)
    : false
  const collapsedSize = paneConstraints?.collapsedSize ?? 0
  const resolvedId = id ?? paneSlot?.id

  const prevSizeRef = useRef<number | undefined>(paneSize)
  const prevCollapsedRef = useRef<boolean>(collapsed)

  useEffect(() => {
    if (paneSize !== undefined && prevSizeRef.current !== paneSize) {
      prevSizeRef.current = paneSize
      onResize?.(paneSize)
    }
  }, [paneSize, onResize])

  useEffect(() => {
    if (prevCollapsedRef.current !== collapsed) {
      prevCollapsedRef.current = collapsed
      onCollapseChange?.(collapsed)
    }
  }, [collapsed, onCollapseChange])

  const hasStructuredSlots = header !== undefined || hasPanelSlotChildren(children)
  const hasAccessibleName = Boolean(props['aria-label'] || props['aria-labelledby'])

  const coreProps = getPanelProps({
    layer: resolvedLayer,
    radius,
    borderWidth,
    padding: hasStructuredSlots ? 'none' : padding,
    collapsed,
    collapsedSize,
    hasAccessibleName
  })

  const mergedStyle = paneSize !== undefined
    ? { flex: `${paneSize} 1 0px`, ...style }
    : style

  const renderedChildren = header !== undefined
    ? hasPanelBodyChild(children)
      ? (
        <>
          <PanelHeader>{header}</PanelHeader>
          {children}
        </>
      )
      : (
        <>
          <PanelHeader>{header}</PanelHeader>
          <PanelBody padding={padding}>{children}</PanelBody>
        </>
      )
    : children

  return (
    <PanelLayerContext.Provider value={{ layer: resolvedLayer }}>
      <PanelContentContext.Provider value={{ padding }}>
        <PanelPaneSlotContext.Provider value={null}>
          <div
            ref={ref}
            id={resolvedId}
            {...coreProps}
            style={mergedStyle}
            className={clsx('pd-reset', 'pd-panel', className)}
            {...props}
          >
            {renderedChildren}
          </div>
        </PanelPaneSlotContext.Provider>
      </PanelContentContext.Provider>
    </PanelLayerContext.Provider>
  )
})
;(Panel as unknown as Record<symbol, boolean>)[PANEL_PANE_MARKER] = true

export default Panel
