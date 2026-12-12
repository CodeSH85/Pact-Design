import {
  createContext,
  useEffect,
  useRef,
  type FormEvent,
  type FormHTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createFormValidationCore,
  getFormActionsProps,
  getFormProps,
  type FormActionsAlign,
  type FormGap,
  type FormValidationCore,
  type FormValidationErrors
} from '@pact-design/core/form'

export type { FormActionsAlign, FormGap, FormValidationErrors }

export interface FormContextValue {
  validationCore: FormValidationCore | null
}

export const FormContext = createContext<FormContextValue>({
  validationCore: null
})

export interface FormSectionProps {
  title?: ReactNode
  description?: ReactNode
  className?: string
  children?: ReactNode
}

export function FormSection({ title, description, className, children }: FormSectionProps) {
  return (
    <div className={clsx('pd-form-section', className)}>
      {(title || description) && (
        <div className="pd-form-section-header">
          {title && <h3 className="pd-form-section-title">{title}</h3>}
          {description && <p className="pd-form-section-description">{description}</p>}
        </div>
      )}
      {children}
    </div>
  )
}

export interface FormActionsProps {
  align?: FormActionsAlign
  className?: string
  children?: ReactNode
}

export function FormActions({ align = 'end', className, children }: FormActionsProps) {
  return (
    <div {...getFormActionsProps({ align })} className={clsx('pd-form-actions', className)}>
      {children}
    </div>
  )
}

export interface FormProps extends FormHTMLAttributes<HTMLFormElement> {
  gap?: FormGap
  validationErrors?: FormValidationErrors
  children?: ReactNode
}

export function Form({
  gap = 'md',
  validationErrors,
  className,
  onReset,
  children,
  ...props
}: FormProps) {
  const coreRef = useRef<FormValidationCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createFormValidationCore(validationErrors)
  }

  useEffect(() => {
    coreRef.current?.syncExternalErrors(validationErrors)
  }, [validationErrors])

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    coreRef.current?.resetClearedFields()
    onReset?.(event)
  }

  return (
    <FormContext.Provider value={{ validationCore: coreRef.current }}>
      <form
        {...getFormProps({ gap })}
        className={clsx('pd-form', className)}
        onReset={handleReset}
        {...props}
      >
        {children}
      </form>
    </FormContext.Provider>
  )
}

export default Form
