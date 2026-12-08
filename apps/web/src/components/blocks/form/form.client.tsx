'use client'

import { useActionState } from 'react'
import { submitForm, type FormState } from '@/integrations/freshservice/actions'
import type { FormType } from '@/integrations/freshservice/schema'
import { buttonClass } from '@/components/ui/button'

type Field = { name: string; type: string; required: boolean; label: string; options?: { value: string; label: string }[] }

const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700'

export function FormClient({ formType, locale, fields, labels, success }: {
  formType: FormType
  locale: 'nn' | 'en'
  fields: Field[]
  labels: { send: string; sending: string; required: string }
  success: React.ReactNode
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitForm.bind(null, formType, locale), { status: 'idle' })

  if (state.status === 'success') {
    return <div role="status" className="rounded-lg bg-emerald-50 p-6 text-emerald-900">{success ?? '✓'}</div>
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      {/* Honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {fields.map((f) => {
        const error = state.errors?.[f.name]
        const common = {
          id: `f-${f.name}`,
          name: f.name,
          required: f.required,
          'aria-invalid': !!error || undefined,
          'aria-describedby': error ? `f-${f.name}-error` : undefined,
          className: inputClass,
        }
        return (
          <div key={f.name}>
            <label htmlFor={`f-${f.name}`} className="font-semibold text-slate-900">
              {f.label} {f.required && <span className="text-red-700" aria-label={labels.required}>*</span>}
            </label>
            {f.type === 'textarea' ? (
              <textarea rows={5} {...common} />
            ) : f.type === 'select' ? (
              <select {...common} defaultValue="">
                <option value="" disabled>–</option>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input type={f.type} {...common} />
            )}
            {error && <p id={`f-${f.name}-error`} className="mt-1 text-sm text-red-700">{error}</p>}
          </div>
        )
      })}
      {state.message && <p role="alert" className="text-red-700">{state.message}</p>}
      <button type="submit" disabled={pending} className={buttonClass('primary')}>
        {pending ? labels.sending : labels.send}
      </button>
    </form>
  )
}
