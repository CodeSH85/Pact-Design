import {
  cloneElement,
  isValidElement,
  useRef,
  type ChangeEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode
} from 'react'
import {
  getFileInputProps,
  type FileCaptureMode
} from '@pact-design/core/file-trigger'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { Button, type ButtonProps } from '../Button/index.ts'

export type { FileCaptureMode }

export interface FileTriggerIcons {
  upload?: IconSlot
}

export interface FileTriggerProps {
  accept?: string
  multiple?: boolean
  directory?: boolean
  capture?: FileCaptureMode
  disabled?: boolean
  onFilesChange?: (files: FileList | null) => void
  label?: ReactNode
  variant?: ButtonProps['variant']
  color?: ButtonProps['color']
  size?: ButtonProps['size']
  icon?: IconSlot
  icons?: FileTriggerIcons
  children?: ReactNode
}

export function FileTrigger({
  accept,
  multiple = false,
  directory = false,
  capture,
  disabled = false,
  onFilesChange,
  label,
  variant = 'subtle',
  color = 'neutral',
  size = 'md',
  icon,
  icons,
  children
}: FileTriggerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const coreInputProps = getFileInputProps({
    accept,
    multiple,
    directory,
    capture,
    disabled
  })

  const openFileDialog = () => {
    if (disabled) return
    inputRef.current?.click()
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFilesChange?.(event.target.files)
    // Reset input value so selecting the same file again still triggers change
    event.target.value = ''
  }

  let trigger: ReactNode
  if (children !== undefined) {
    if (isValidElement<{ onClick?: (event: MouseEvent) => void; disabled?: boolean }>(children)) {
      const child = children as ReactElement<{ onClick?: (event: MouseEvent) => void; disabled?: boolean }>
      trigger = cloneElement(child, {
        disabled: child.props.disabled ?? disabled,
        onClick: (event: MouseEvent) => {
          child.props.onClick?.(event)
          if (!event.defaultPrevented) {
            openFileDialog()
          }
        }
      })
    } else {
      trigger = children
    }
  } else {
    trigger = (
      <Button
        variant={variant}
        color={color}
        size={size}
        disabled={disabled}
        onClick={openFileDialog}
      >
        {renderIcon(icon ?? icons?.upload, 'upload', 'pd-field-icon')}
        <span>{label ?? 'Choose file'}</span>
      </Button>
    )
  }

  return (
    <>
      <input
        ref={inputRef}
        {...coreInputProps}
        style={{ display: 'none' }}
        onChange={handleChange}
      />
      {trigger}
    </>
  )
}

export default FileTrigger
