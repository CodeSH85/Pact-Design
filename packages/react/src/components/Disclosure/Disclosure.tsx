import {
  Children,
  isValidElement,
  useContext,
  useId,
  useMemo,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createDisclosureCore,
  createDisclosureIds,
  getDisclosurePanelProps,
  getDisclosureRootProps,
  getDisclosureTriggerProps,
  type DisclosureCore
} from '@pact-design/core/disclosure'
import { renderIcon } from '../../icons/index.ts'
import { dataAttrs, useCoreStore } from '../../internal/index.ts'
import { Button } from '../Button/index.ts'
import {
  DisclosureContext,
  DisclosureGroupContext,
  type DisclosureIconPosition,
  type DisclosureIcons,
  type DisclosurePanelIndent,
  type DisclosureSize,
  type DisclosureVariant
} from './DisclosureContext.ts'

export type {
  DisclosureIconPosition,
  DisclosureIcons,
  DisclosurePanelIndent,
  DisclosureSize,
  DisclosureVariant
}

export type DisclosureHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface DisclosureIconRenderProps {
  open: boolean
}

export interface DisclosureIconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  rotate?: boolean
  children?: ReactNode | ((state: DisclosureIconRenderProps) => ReactNode)
}

export function DisclosureIcon({
  rotate,
  className,
  children,
  ...props
}: DisclosureIconProps) {
  const disclosureContext = useContext(DisclosureContext)
  const groupContext = useContext(DisclosureGroupContext)

  const open = disclosureContext.open
  const isRenderProp = typeof children === 'function'
  const resolvedRotate = rotate ?? !isRenderProp
  const resolvedIcons = disclosureContext.icons ?? groupContext.icons

  const content = isRenderProp
    ? children({ open })
    : children !== undefined
      ? children
      : renderIcon(resolvedIcons?.chevron, 'chevronRight')

  return (
    <span
      {...dataAttrs({ rotate: resolvedRotate ? 'true' : 'false' })}
      aria-hidden="true"
      className={clsx('pd-disclosure-icon', className)}
      {...props}
    >
      {content}
    </span>
  )
}

export interface DisclosurePanelProps extends HTMLAttributes<HTMLDivElement> {
  indent?: DisclosurePanelIndent
  children?: ReactNode
}

export function DisclosurePanel({
  indent,
  className,
  children,
  ...props
}: DisclosurePanelProps) {
  const disclosureContext = useContext(DisclosureContext)
  const groupContext = useContext(DisclosureGroupContext)
  const resolvedIndent = indent ?? disclosureContext.panelIndent ?? groupContext.panelIndent
  const panelProps = disclosureContext.ids
    ? getDisclosurePanelProps({
      ids: disclosureContext.ids,
      open: disclosureContext.open,
      indent: resolvedIndent
    })
    : { hidden: !disclosureContext.open }

  return (
    <div
      {...panelProps}
      className={clsx('pd-disclosure-panel', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export interface DisclosureHeaderProps {
  title?: ReactNode
  level?: DisclosureHeadingLevel
  icons?: DisclosureIcons
  iconPosition?: DisclosureIconPosition
  hideIcon?: boolean
  size?: DisclosureSize
  className?: string
  children?: ReactNode
}

function renderCustomHeaderChildren(children: ReactNode): ReactNode[] {
  const nodes = Children.toArray(children)
  const output: ReactNode[] = []
  let titleBuffer: ReactNode[] = []
  let segmentIndex = 0

  const flushTitleBuffer = () => {
    if (titleBuffer.length === 0) return
    output.push(
      <span key={`title-${segmentIndex++}`} className="pd-disclosure-title">
        {titleBuffer}
      </span>
    )
    titleBuffer = []
  }

  for (const node of nodes) {
    if (isValidElement(node) && node.type === DisclosureIcon) {
      flushTitleBuffer()
      output.push(node)
    } else {
      titleBuffer.push(node)
    }
  }
  flushTitleBuffer()

  return output
}

export function DisclosureHeader({
  title,
  level = 3,
  icons,
  iconPosition,
  hideIcon,
  size,
  className,
  children
}: DisclosureHeaderProps) {
  const disclosureContext = useContext(DisclosureContext)
  const groupContext = useContext(DisclosureGroupContext)

  const resolvedIconPosition: DisclosureIconPosition =
    iconPosition ?? disclosureContext.iconPosition ?? groupContext.iconPosition ?? 'end'
  const resolvedHideIcon =
    hideIcon ?? disclosureContext.hideIcon ?? groupContext.hideIcon ?? false
  const resolvedSize: DisclosureSize =
    size ?? disclosureContext.size ?? groupContext.size ?? 'md'
  const resolvedIcons = icons ?? disclosureContext.icons ?? groupContext.icons

  const hasCustomIconSlot =
    title === undefined &&
    Children.toArray(children).some(
      (child) => isValidElement(child) && child.type === DisclosureIcon
    )

  const chevron = resolvedHideIcon
    ? null
    : renderIcon(resolvedIcons?.chevron, 'chevronRight', 'pd-disclosure-chevron')

  const HeadingTag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  const triggerProps = disclosureContext.ids
    ? getDisclosureTriggerProps({
      ids: disclosureContext.ids,
      open: disclosureContext.open,
      disabled: disclosureContext.disabled,
      iconPosition: resolvedIconPosition
    })
    : {
      'aria-expanded': disclosureContext.open ? ('true' as const) : ('false' as const),
      disabled: disclosureContext.disabled ? true : undefined,
      ...dataAttrs({ 'icon-position': resolvedIconPosition })
    }

  return (
    <HeadingTag className="pd-disclosure-heading">
      <Button
        variant="ghost"
        color="neutral"
        size={resolvedSize}
        {...triggerProps}
        className={clsx('pd-disclosure-trigger', className)}
        onClick={disclosureContext.toggle}
      >
        {hasCustomIconSlot ? (
          renderCustomHeaderChildren(children)
        ) : (
          <>
            {resolvedIconPosition === 'start' && chevron}
            <span className="pd-disclosure-title">{title ?? children}</span>
            {resolvedIconPosition === 'end' && chevron}
          </>
        )}
      </Button>
    </HeadingTag>
  )
}

export interface DisclosureProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  id?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  variant?: DisclosureVariant
  size?: DisclosureSize
  iconPosition?: DisclosureIconPosition
  panelIndent?: DisclosurePanelIndent
  hideIcon?: boolean
  title?: ReactNode
  icons?: DisclosureIcons
  headerProps?: Omit<DisclosureHeaderProps, 'title' | 'children'>
  panelProps?: DisclosurePanelProps
  children?: ReactNode
}

export function Disclosure({
  id,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  title,
  variant,
  size,
  iconPosition,
  panelIndent,
  hideIcon,
  icons,
  headerProps,
  panelProps,
  className,
  children,
  ...props
}: DisclosureProps) {
  const generatedId = useId()
  const itemId = id ?? generatedId
  const ids = useMemo(() => createDisclosureIds(generatedId), [generatedId])
  const groupContext = useContext(DisclosureGroupContext)

  const coreRef = useRef<DisclosureCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createDisclosureCore(defaultOpen)
  }
  const coreState = useCoreStore(coreRef.current.store)

  const isInGroup = Boolean(groupContext.isItemExpanded && groupContext.toggleItem)
  const isControlled = open !== undefined
  const resolvedOpen = isControlled
    ? open
    : isInGroup
      ? groupContext.isItemExpanded!(itemId)
      : coreState.open
  const resolvedDisabled = Boolean(disabled ?? groupContext.disabled)

  const toggle = () => {
    if (resolvedDisabled) return
    const nextOpen = !resolvedOpen
    if (isInGroup && !isControlled) {
      groupContext.toggleItem!(itemId)
    } else if (!isControlled) {
      coreRef.current?.setOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }

  const resolvedVariant = variant ?? groupContext.variant ?? 'bordered'
  const resolvedSize = size ?? groupContext.size ?? 'md'
  const resolvedIconPosition = iconPosition ?? groupContext.iconPosition ?? 'end'
  const resolvedPanelIndent = panelIndent ?? groupContext.panelIndent ?? false
  const resolvedHideIcon = hideIcon ?? groupContext.hideIcon ?? false
  const resolvedIcons = icons ?? groupContext.icons

  const rootProps = getDisclosureRootProps({
    variant: resolvedVariant,
    size: resolvedSize,
    grouped: groupContext.isGrouped
  })

  return (
    <DisclosureContext.Provider
      value={{
        ids,
        open: resolvedOpen,
        disabled: resolvedDisabled,
        toggle,
        size: resolvedSize,
        iconPosition: resolvedIconPosition,
        panelIndent: resolvedPanelIndent,
        hideIcon: resolvedHideIcon,
        icons: resolvedIcons
      }}
    >
      <div
        id={id}
        {...rootProps}
        className={clsx('pd-disclosure', className)}
        {...props}
      >
        {title ? (
          <>
            <DisclosureHeader
              title={title}
              icons={resolvedIcons}
              iconPosition={resolvedIconPosition}
              hideIcon={resolvedHideIcon}
              size={resolvedSize}
              {...headerProps}
            />
            <DisclosurePanel {...panelProps}>
              {children}
            </DisclosurePanel>
          </>
        ) : (
          children
        )}
      </div>
    </DisclosureContext.Provider>
  )
}

export {
  DisclosureGroup,
  type DisclosureGroupItemData,
  type DisclosureGroupProps,
  type DisclosureGroupVariant
} from '../DisclosureGroup/index.ts'

export default Disclosure
