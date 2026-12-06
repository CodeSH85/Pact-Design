import { useContext, type ReactNode } from 'react'
import {
  Disclosure as AriaDisclosure,
  DisclosurePanel as AriaDisclosurePanel,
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
  extra?: ReactNode
  className?: string
  children?: ReactNode
}

export function DisclosureHeader({
  title,
  icons,
  iconPosition,
  hideIcon,
  size,
  extra,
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

  const chevron = resolvedHideIcon
    ? null
    : renderIcon(resolvedIcons?.chevron, 'chevronRight', 'pd-disclosure-chevron')

  const hasExtra = extra !== undefined && extra !== null && extra !== false

  return (
    <AriaHeading className="pd-disclosure-heading">
      <Button
        slot="trigger"
        variant="ghost"
        size={resolvedSize}
        {...dataAttrs({ 'icon-position': resolvedIconPosition })}
        className={pdClass(className, 'pd-disclosure-trigger')}
      >
        {resolvedIconPosition === 'start' && chevron}
        <span className="pd-disclosure-title">{title ?? children}</span>
        {hasExtra && <span className="pd-disclosure-extra">{extra}</span>}
        {resolvedIconPosition === 'end' && chevron}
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
  extra?: ReactNode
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
  extra,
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
              extra={extra}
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
