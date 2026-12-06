import {
  Children,
  isValidElement,
  useContext,
  type HTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  Disclosure as AriaDisclosure,
  DisclosurePanel as AriaDisclosurePanel,
  DisclosureStateContext,
  type DisclosurePanelProps as AriaDisclosurePanelProps,
  type DisclosureProps as AriaDisclosureProps,
  Heading as AriaHeading
} from 'react-aria-components'
import { renderIcon } from '../../icons/index.ts'
import { dataAttrs, pdClass } from '../../internal/index.ts'
import { resolveDisableableProps, type DisableableProps } from '../../utils/index.ts'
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

function resolveIndentAttr(indent?: DisclosurePanelIndent): string | undefined {
  if (indent === true) return 'aligned'
  if (indent === 'sm' || indent === 'md' || indent === 'lg') return indent
  return undefined
}

export interface DisclosureIconRenderProps {
  isExpanded: boolean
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
  const disclosureState = useContext(DisclosureStateContext)
  const disclosureContext = useContext(DisclosureContext)
  const groupContext = useContext(DisclosureGroupContext)

  const isExpanded = disclosureState?.isExpanded ?? false
  const isRenderProp = typeof children === 'function'
  const resolvedRotate = rotate ?? !isRenderProp
  const resolvedIcons = disclosureContext.icons ?? groupContext.icons

  const content = isRenderProp
    ? children({ isExpanded })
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

export interface DisclosurePanelProps extends Omit<AriaDisclosurePanelProps, 'children'> {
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
  const resolvedIndent = resolveIndentAttr(
    indent ?? disclosureContext.panelIndent ?? groupContext.panelIndent
  )

  return (
    <AriaDisclosurePanel
      {...dataAttrs({ indent: resolvedIndent })}
      className={pdClass(className, 'pd-disclosure-panel')}
      {...props}
    >
      {children}
    </AriaDisclosurePanel>
  )
}

export interface DisclosureHeaderProps {
  title?: ReactNode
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

  return (
    <AriaHeading className="pd-disclosure-heading">
      <Button
        slot="trigger"
        variant="ghost"
        color="neutral"
        size={resolvedSize}
        {...dataAttrs({ 'icon-position': resolvedIconPosition })}
        className={pdClass(className, 'pd-disclosure-trigger')}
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
    </AriaHeading>
  )
}

export interface DisclosureProps
  extends Omit<AriaDisclosureProps, 'children'>,
  DisableableProps {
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
  const groupContext = useContext(DisclosureGroupContext)
  const resolvedVariant = variant ?? groupContext.variant ?? 'bordered'
  const resolvedSize = size ?? groupContext.size ?? 'md'
  const resolvedIconPosition = iconPosition ?? groupContext.iconPosition ?? 'end'
  const resolvedPanelIndent = panelIndent ?? groupContext.panelIndent ?? false
  const resolvedHideIcon = hideIcon ?? groupContext.hideIcon ?? false
  const resolvedIcons = icons ?? groupContext.icons
  const ariaProps = resolveDisableableProps(props)

  return (
    <DisclosureContext.Provider
      value={{
        size: resolvedSize,
        iconPosition: resolvedIconPosition,
        panelIndent: resolvedPanelIndent,
        hideIcon: resolvedHideIcon,
        icons: resolvedIcons
      }}
    >
      <AriaDisclosure
        {...dataAttrs({
          variant: resolvedVariant,
          size: resolvedSize,
          grouped: groupContext.isGrouped
        })}
        className={pdClass(className, 'pd-disclosure')}
        {...ariaProps}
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
      </AriaDisclosure>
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
