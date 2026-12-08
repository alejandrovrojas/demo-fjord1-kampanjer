/** Form definitions mirrored from the old Freshservice-backed forms on fjord1.no. */
export const FORM_TYPES = ['feedback', 'groupRegistration', 'sponsorApplication'] as const
export type FormType = (typeof FORM_TYPES)[number]

export type FieldDef = {
  name: string
  label: { nn: string; en: string }
  type: 'text' | 'email' | 'textarea' | 'datetime-local' | 'select' | 'tel' | 'number'
  required?: boolean
  options?: { value: string; label: { nn: string; en: string } }[]
}

export const FORMS: Record<FormType, { fields: FieldDef[]; subject: { nn: string; en: string } }> = {
  feedback: {
    subject: { nn: 'Tilbakemelding frå nettstaden', en: 'Feedback from website' },
    fields: [
      {
        name: 'category', type: 'select', required: true, label: { nn: 'Type tilbakemelding', en: 'Type of feedback' },
        options: [
          { value: 'general_feedback', label: { nn: 'Generell tilbakemelding', en: 'General feedback' } },
          { value: 'customer_complaint', label: { nn: 'Kundeklage', en: 'Customer complaint' } },
        ],
      },
      { name: 'name', type: 'text', required: true, label: { nn: 'Namn', en: 'Name' } },
      { name: 'email', type: 'email', required: true, label: { nn: 'E-post', en: 'Email' } },
      { name: 'connection', type: 'text', label: { nn: 'Samband', en: 'Route' } },
      { name: 'ferryName', type: 'text', label: { nn: 'Namn på ferja', en: 'Ferry name' } },
      { name: 'timeOfIncident', type: 'datetime-local', label: { nn: 'Tidspunkt', en: 'Time of incident' } },
      { name: 'comment', type: 'textarea', required: true, label: { nn: 'Kommentar', en: 'Comment' } },
    ],
  },
  groupRegistration: {
    subject: { nn: 'Grupperegistrering', en: 'Group registration' },
    fields: [
      { name: 'organisation', type: 'text', required: true, label: { nn: 'Organisasjon/gruppe', en: 'Organisation/group' } },
      { name: 'name', type: 'text', required: true, label: { nn: 'Kontaktperson', en: 'Contact person' } },
      { name: 'email', type: 'email', required: true, label: { nn: 'E-post', en: 'Email' } },
      { name: 'phone', type: 'tel', label: { nn: 'Telefon', en: 'Phone' } },
      { name: 'connection', type: 'text', required: true, label: { nn: 'Samband', en: 'Route' } },
      { name: 'travelDate', type: 'datetime-local', required: true, label: { nn: 'Reisetidspunkt', en: 'Time of travel' } },
      { name: 'passengers', type: 'number', required: true, label: { nn: 'Tal på passasjerar', en: 'Number of passengers' } },
      { name: 'comment', type: 'textarea', label: { nn: 'Kommentar', en: 'Comment' } },
    ],
  },
  sponsorApplication: {
    subject: { nn: 'Søknad om sponsormidlar', en: 'Sponsorship application' },
    fields: [
      { name: 'organisation', type: 'text', required: true, label: { nn: 'Lag/organisasjon', en: 'Club/organisation' } },
      { name: 'name', type: 'text', required: true, label: { nn: 'Kontaktperson', en: 'Contact person' } },
      { name: 'email', type: 'email', required: true, label: { nn: 'E-post', en: 'Email' } },
      { name: 'phone', type: 'tel', label: { nn: 'Telefon', en: 'Phone' } },
      { name: 'amount', type: 'number', label: { nn: 'Omsøkt beløp (kr)', en: 'Amount applied for (NOK)' } },
      { name: 'purpose', type: 'textarea', required: true, label: { nn: 'Kva skal midlane brukast til?', en: 'What will the funds be used for?' } },
    ],
  },
}
