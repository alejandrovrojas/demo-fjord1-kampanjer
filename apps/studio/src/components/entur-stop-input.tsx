import { useCallback, useEffect, useState } from 'react'
import { set, setIfMissing, type ObjectInputProps } from 'sanity'
import { Badge, Box, Card, Checkbox, Flex, Inline, Stack, Text } from '@sanity/ui'
import { Autocomplete } from '@sanity/ui/autocomplete'
import { SearchIcon } from '@sanity/icons/Search'
import { displayStopName, type EnturLine } from '@fjord1/entur'
import { searchStops, useEnturSearch, type StopSearchHit } from '../entur/search'
import { findLinesBetween } from '../entur/use-route-network'

type StopValue = { name?: string; enturStopPlaceId?: string }

const CATEGORY_LABELS: Record<string, string> = {
  ferryStop: 'Ferjekai',
  ferryPort: 'Ferjeterminal',
  harbourPort: 'Hamn',
  onstreetBus: 'Buss',
  busStation: 'Busstasjon',
  railStation: 'Tog',
  airport: 'Flyplass',
}

/** Boat lines that call at the chosen stop – an empty list means the stop is probably wrong. */
function useBoatLinesAt(stopId: string | undefined) {
  const [lines, setLines] = useState<EnturLine[] | null>(null)
  useEffect(() => {
    if (!stopId) return
    let cancelled = false
    findLinesBetween([stopId]).then(
      (result) => !cancelled && setLines(result),
      () => !cancelled && setLines(null),
    )
    return () => {
      cancelled = true
    }
  }, [stopId])
  return stopId ? lines : null
}

/**
 * A samband stop with search in Entur's stop register: picking a result fills in the NSR id and position
 * (and the name, when empty). The regular fields stay below for adjustments.
 */
export function EnturStopInput(props: ObjectInputProps) {
  const value = (props.value ?? {}) as StopValue
  const [query, setQuery] = useState('')
  const [boatOnly, setBoatOnly] = useState(true)
  const [resetKey, setResetKey] = useState(0)
  const search = useCallback(
    (text: string, signal: AbortSignal) => searchStops(text, { boatOnly, signal }),
    [boatOnly],
  )
  const { results, loading, error } = useEnturSearch(query, search)
  const lines = useBoatLinesAt(value.enturStopPlaceId)

  const choose = (hit: StopSearchHit) => {
    props.onChange([
      setIfMissing({ _type: props.schemaType.name }),
      set(hit.id, ['enturStopPlaceId']),
      set({ _type: 'geopoint', lat: hit.lat, lng: hit.lng }, ['location']),
      ...(value.name ? [] : [set(displayStopName(hit.name), ['name'])]),
    ])
    setQuery('')
    setResetKey((k) => k + 1)
  }

  return (
    <Stack gap={3}>
      <Stack gap={2}>
        <Autocomplete
          key={resetKey}
          id={`${props.id}-entur-search`}
          icon={SearchIcon}
          placeholder="Søk etter kai i Entur …"
          openButton={false}
          loading={loading}
          readOnly={props.readOnly}
          options={results.map((hit) => ({ value: hit.id, hit }))}
          filterOption={() => true}
          onQueryChange={(q) => setQuery(q ?? '')}
          onSelect={(id) => {
            const hit = results.find((r) => r.id === id)
            if (hit) choose(hit)
          }}
          renderValue={(_, option) => option?.hit.name ?? ''}
          renderOption={({ hit }) => (
            <Card as="button" padding={3} radius={2}>
              <Flex align="center" gap={3}>
                <Box flex={1}>
                  <Stack gap={2}>
                    <Text weight="semibold">{hit.name}</Text>
                    <Text size={1} muted>
                      {[hit.locality, hit.county].filter(Boolean).join(', ')} · {hit.id}
                    </Text>
                  </Stack>
                </Box>
                <Inline gap={1}>
                  {hit.categories.slice(0, 3).map((c) => (
                    <Badge
                      key={c}
                      tone={c.startsWith('ferry') || c === 'harbourPort' ? 'primary' : 'default'}
                      fontSize={0}
                    >
                      {CATEGORY_LABELS[c] ?? c}
                    </Badge>
                  ))}
                </Inline>
              </Flex>
            </Card>
          )}
        />
        <Flex align="center" gap={2}>
          <Checkbox
            id={`${props.id}-all-stops`}
            checked={!boatOnly}
            onChange={() => setBoatOnly((b) => !b)}
          />
          <Text size={1} muted>
            <label htmlFor={`${props.id}-all-stops`}>
              Vis alle typer stoppesteder (ikke bare kaier)
            </label>
          </Text>
        </Flex>
        {error && (
          <Text size={1} muted>
            Søket i Entur feilet: {error}
          </Text>
        )}
      </Stack>

      {value.enturStopPlaceId && lines && (
        <Card padding={3} radius={2} border tone={lines.length ? 'positive' : 'caution'}>
          {lines.length ? (
            <Stack gap={2}>
              <Text size={1} weight="semibold">
                Båtlinjer som stopper her
              </Text>
              <Inline gap={1}>
                {lines.map((line) => (
                  <Badge key={line.id} title={line.id}>
                    {line.publicCode ? `${line.publicCode} · ` : ''}
                    {line.name}
                  </Badge>
                ))}
              </Inline>
            </Stack>
          ) : (
            <Text size={1}>
              Ingen båtlinjer i Entur stopper ved {value.enturStopPlaceId}. Sjekk at det er riktig kai
              – avganger og strekninger vil mangle.
            </Text>
          )}
        </Card>
      )}

      {props.renderDefault(props)}
    </Stack>
  )
}
