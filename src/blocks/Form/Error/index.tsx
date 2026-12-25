'use client'

import * as React from 'react'
import { useFormContext } from 'react-hook-form'

export const Error = ({ name, fieldId }: { name: string; fieldId: string }) => {
  const {
    formState: { errors },
  } = useFormContext()
  return (
    <div className="site-form__error" id={fieldId + "-error"}>
      {(errors[name]?.message as string) || 'This field is required'}
    </div>
  )
}
