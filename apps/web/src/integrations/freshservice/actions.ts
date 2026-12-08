'use server'

import { FORMS, FORM_TYPES, type FormType } from './schema'

export type FormState = { status: 'idle' | 'success' | 'error'; errors?: Record<string, string>; message?: string }

const DOMAIN = process.env.FRESHSERVICE_DOMAIN // e.g. fjord1.freshservice.com
const API_KEY = process.env.FRESHSERVICE_API_KEY

/**
 * Creates a Freshservice ticket (POST /api/v2/tickets). Replaces the old Symfony form controllers.
 * Without credentials (local/POC) the submission is validated and logged instead.
 */
export async function submitForm(formType: FormType, locale: 'nn' | 'en', _prev: FormState, formData: FormData): Promise<FormState> {
  if (!FORM_TYPES.includes(formType)) return { status: 'error', message: 'Unknown form' }
  if (formData.get('website')) return { status: 'success' } // honeypot

  const def = FORMS[formType]
  const values: Record<string, string> = {}
  const errors: Record<string, string> = {}
  for (const field of def.fields) {
    const value = String(formData.get(field.name) ?? '').trim()
    if (field.required && !value) errors[field.name] = locale === 'en' ? 'Required' : 'Påkravd'
    else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field.name] = locale === 'en' ? 'Invalid email' : 'Ugyldig e-post'
    values[field.name] = value.slice(0, 5000)
  }
  if (Object.keys(errors).length) return { status: 'error', errors }

  const description = def.fields
    .filter((f) => values[f.name])
    .map((f) => `<p><strong>${escapeHtml(f.label[locale])}:</strong> ${escapeHtml(values[f.name]!)}</p>`)
    .join('')

  if (!DOMAIN || !API_KEY) {
    console.info('[freshservice] credentials missing – would create ticket', { formType, values })
    return { status: 'success' }
  }

  const res = await fetch(`https://${DOMAIN}/api/v2/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`${API_KEY}:X`)}` },
    body: JSON.stringify({
      subject: def.subject[locale],
      description,
      email: values.email,
      name: values.name,
      priority: 1,
      status: 2,
      source: 2,
      custom_fields: { form_type: formType, category: values.category },
    }),
    signal: AbortSignal.timeout(8000),
  })
  return res.ok ? { status: 'success' } : { status: 'error', message: locale === 'en' ? 'Something went wrong. Please try again.' : 'Noko gjekk gale. Prøv igjen.' }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}
