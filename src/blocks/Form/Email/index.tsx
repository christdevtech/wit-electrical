import type { EmailField } from '@payloadcms/plugin-form-builder/types'
import type { FieldErrorsImpl, FieldValues, UseFormRegister } from 'react-hook-form'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import React from 'react'

import { Error } from '../Error'
import { Width } from '../Width'

export const Email: React.FC<
  EmailField & {
    errors: Partial<FieldErrorsImpl>
    fieldId?: string
    register: UseFormRegister<FieldValues>
  }
> = ({ name, fieldId = name, defaultValue, errors, label, register, required, width }) => {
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
      <Input
        defaultValue={defaultValue}
        id={fieldId} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? fieldId + "-error" : undefined}
        type="email"
        autoComplete="email"
        {...register(name, { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address." }, required })}
      />

      {errors[name] && <Error name={name} fieldId={fieldId} />}
    </Width>
  )
}
