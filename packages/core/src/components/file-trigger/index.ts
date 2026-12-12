export type FileCaptureMode = 'user' | 'environment'

export interface FileTriggerCoreOptions {
  accept?: string
  multiple?: boolean
  directory?: boolean
  capture?: FileCaptureMode
  disabled?: boolean
}

export interface FileInputAttributes {
  type: 'file'
  accept?: string
  multiple?: boolean
  capture?: FileCaptureMode
  disabled?: boolean
  tabIndex: -1
  'aria-hidden': 'true'
  webkitdirectory?: ''
}

export function getFileInputProps(options: FileTriggerCoreOptions = {}): FileInputAttributes {
  return {
    type: 'file',
    accept: options.accept,
    multiple: options.multiple ? true : undefined,
    capture: options.capture,
    disabled: options.disabled ? true : undefined,
    tabIndex: -1,
    'aria-hidden': 'true',
    ...(options.directory ? { webkitdirectory: '' as const } : {})
  }
}
