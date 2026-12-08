import 'server-only'

const ENDPOINT = 'https://api.entur.io/journey-planner/v3/graphql'
/** Entur requires identifying clients: <company>-<application>. */
const CLIENT_NAME = process.env.ENTUR_CLIENT_NAME ?? 'fjord1-web'

export class EnturError extends Error {}

export async function enturQuery<T>(
  query: string,
  variables: Record<string, unknown>,
  { timeoutMs = 4000 } = {},
): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'ET-Client-Name': CLIENT_NAME },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new EnturError(`Entur responded ${res.status}`)
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] }
  if (json.errors?.length || !json.data)
    throw new EnturError(json.errors?.map((e) => e.message).join('; ') ?? 'Empty response')
  return json.data
}
