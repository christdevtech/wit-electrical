'use client'

import type { Form as FormType } from '@payloadcms/plugin-form-builder/types'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { FormProvider, useForm, type FieldValues } from 'react-hook-form'
import { ArrowUpRight, CheckCircle2, LoaderCircle } from 'lucide-react'

import type { FormBlock as FormBlockData } from '@/payload-types'
import { BlockWrapper } from '@/components/BlockWrapper'
import { CMSLink } from '@/components/Link'
import RichText from '@/components/RichText'
import { Button } from '@/components/ui/button'
import { getClientSideURL } from '@/utilities/getURL'
import { lucideIcons } from '@/utilities/lucideIcons'
import { cn } from '@/utilities/ui'
import { fields } from './fields'

type Props = Omit<FormBlockData, 'form'> & { form: FormType; className?: string }

export function FormBlock({ form, enableIntro, introContent, layout, sidebarTitle,
  sidebarDescription, sidebarContacts, className, id, blockId, ...background }: Props) {
  const instanceId = useId()
  const router = useRouter()
  const methods = useForm<FieldValues>()
  const { handleSubmit, formState: { isSubmitting } } = methods
  const [submitted, setSubmitted] = useState(false)
  const [failure, setFailure] = useState<string>()
  const showSidebar = layout === 'splitSidebar' &&
    Boolean(sidebarTitle || sidebarDescription || sidebarContacts?.length)

  if (!form || typeof form !== 'object' || !form.id) return null

  async function submit(values: FieldValues) {
    setFailure(undefined)
    try {
      const response = await fetch(getClientSideURL() + '/api/form-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: form.id,
          submissionData: Object.entries(values).map(([field, value]) => ({ field, value })),
        }),
      })
      if (!response.ok) {
        const result = await response.json().catch((): null => null) as { errors?: { message?: string }[] } | null
        setFailure(result?.errors?.[0]?.message || 'Your message could not be sent. Please try again.')
        return
      }
      setSubmitted(true)
      if (form.confirmationType === 'redirect' && form.redirect?.url) {
        router.push(form.redirect.url)
      }
    } catch {
      setFailure('Your message could not be sent. Check your connection and try again.')
    }
  }

  return (
    <BlockWrapper {...background} blockId={blockId ?? id} className={cn('site-block', className)}>
      <div className="container">
        <div className={cn('site-form', showSidebar && 'site-form--split')}>
          {showSidebar && (
            <aside className="site-form__aside">
              {sidebarTitle && <h2 className="site-title">{sidebarTitle}</h2>}
              {sidebarDescription && <p>{sidebarDescription}</p>}
              {Boolean(sidebarContacts?.length) && (
                <ul className="site-form__contacts">
                  {sidebarContacts?.map(({ id, icon, link }, index) => {
                    const Icon = icon ? lucideIcons[icon as keyof typeof lucideIcons] : undefined
                    return (
                      <li key={id ?? index}>
                        {Icon && <span className="site-icon"><Icon size={19} aria-hidden="true" /></span>}
                        <CMSLink {...link} appearance="inline" />
                      </li>
                    )
                  })}
                </ul>
              )}
            </aside>
          )}
          <div className="site-form__body">
            {submitted ? (
              <div className="site-form__result" role="status">
                <CheckCircle2 size={32} aria-hidden="true" />
                {form.confirmationType === 'message' && form.confirmationMessage ? (
                  <RichText data={form.confirmationMessage} enableGutter={false} />
                ) : 'Thank you. Your message has been sent.'}
              </div>
            ) : (
              <>
                {enableIntro && introContent && (
                  <RichText className="site-form__intro" data={introContent} enableGutter={false} />
                )}
                <FormProvider {...methods}>
                  <form id={instanceId} onSubmit={handleSubmit(submit)} aria-busy={isSubmitting} noValidate>
                    <div className="site-form__fields">
                      {form.fields?.map((field, index) => {
                        // The block type selects the field component for this entry.
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const Field = fields[field.blockType as keyof typeof fields] as React.FC<any>
                        return Field ? (
                          <Field key={index} {...methods} form={form} {...field}
                            fieldId={instanceId + "-" + index} errors={methods.formState.errors} />
                        ) : null
                      })}
                    </div>
                    {failure && <p className="site-form__error" role="alert">{failure}</p>}
                    <div className="site-form__submit">
                      <Button type="submit" className="site-action" disabled={isSubmitting}>
                        {isSubmitting ? 'Sending…' : form.submitButtonLabel || 'Send message'}
                        {isSubmitting ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> :
                          <ArrowUpRight size={18} aria-hidden="true" />}
                      </Button>
                    </div>
                  </form>
                </FormProvider>
              </>
            )}
          </div>
        </div>
      </div>
    </BlockWrapper>
  )
}
