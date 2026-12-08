/** Dates on the site are Norwegian calendar days (YYYY-MM-DD in Europe/Oslo), whatever the server's time zone. */

const TZ = 'Europe/Oslo'
const ymd = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Norwegian calendar day of an instant, e.g. "2026-10-01". */
export const osloDate = (instant: Date | string = new Date()) =>
  ymd.format(typeof instant === 'string' ? new Date(instant) : instant)

export const isIsoDate = (value: string | undefined): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`))

/** Midnight in Norway on the given day as an ISO string with offset, e.g. "2026-10-03T00:00:00+02:00". */
export function osloMidnight(date: string) {
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((p) => p.type === 'timeZoneName')!
    .value.replace('GMT', '')
  return `${date}T00:00:00${offset || '+00:00'}`
}

/** Days from today a visitor may pick departures for. */
export const MAX_DAYS_AHEAD = 180

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
