import type { TextField } from '@payloadcms/plugin-form-builder/types'
import type { FieldErrorsImpl, FieldValues, UseFormRegister } from 'react-hook-form'

import { Label } from '@/components/ui/label'
import { Textarea as TextAreaComponent } from '@/components/ui/textarea'
import React from 'react'

import { Error } from '../Error'
import { Width } from '../Width'

export const Textarea: React.FC<
  TextField & {
    errors: Partial<FieldErrorsImpl>
    fieldId?: string
    register: UseFormRegister<FieldValues>
    rows?: number
  }
> = ({ name, fieldId = name, defaultValue, errors, label, register, required, rows = 3, width }) => {
  return (
    <Width width={width}>
      <Label htmlFor={fieldId}>
        {label}

        {required && (
          <span className="required">
            * <span className="sr-only">(required)</span>
          </span>
        )}
      </Label>

      <TextAreaComponent
        defaultValue={defaultValue}
        id={fieldId} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? fieldId + "-error" : undefined}
        rows={rows}
        {...register(name, { required: required })}
      />

      {errors[name] && <Error name={name} fieldId={fieldId} />}
    </Width>
  )
}
