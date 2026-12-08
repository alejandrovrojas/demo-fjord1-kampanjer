import { useEffect, useState } from 'react'
import { insert, setIfMissing, useFormValue, type ArrayOfObjectsInputProps } from 'sanity'
import { Badge, Box, Button, Card, Flex, Stack, Text } from '@sanity/ui'
import { Autocomplete } from '@sanity/ui/autocomplete'
import { AddIcon } from '@sanity/icons/Add'
import { SearchIcon } from '@sanity/icons/Search'
import type { EnturLine } from '@fjord1/entur'
import { endStopIds, findLinesBetween, type RouteEnturFields } from '../entur/use-route-network'
import { searchLines, useEnturSearch } from '../entur/search'

type StoredLine = { _key: string; lineId?: string }

/** Default array input + search for boat lines in Entur + suggestions: the lines between the samband's end stops. */
export function EnturLinesInput(props: ArrayOfObjectsInputProps) {
  const route = useFormValue([]) as RouteEnturFields | undefined
  const ends = route ? endStopIds(route) : []
  const chosen = new Set(((props.value ?? []) as StoredLine[]).map((l) => l.lineId))
  const [suggestions, setSuggestions] = useState<EnturLine[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const search = useEnturSearch(query, searchLines)

  useEffect(() => {
    if (ends.length !== 2) return setSuggestions([])
    let cancelled = false
    findLinesBetween(ends).then(
      (lines) => !cancelled && setSuggestions(lines),
      (err: Error) => !cancelled && setError(err.message),
    )
    return () => {
      cancelled = true
    }
  }, [ends.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = (line: EnturLine) =>
    props.onChange([
      setIfMissing([]),
      insert(
        [
          {
            _type: 'enturLine',
            _key: crypto.randomUUID().slice(0, 12),
            lineId: line.id,
            name: line.name,
            publicCode: line.publicCode ?? undefined,
          },
        ],
        'after',
        [-1],
      ),
    ])

  const open = suggestions?.filter((l) => !chosen.has(l.id)) ?? []

  return (
    <Stack gap={3}>
      {props.renderDefault(props)}
      <Autocomplete
        key={resetKey}
        id={`${props.id}-line-search`}
        icon={SearchIcon}
        placeholder="Søk etter båtlinje i Entur – navn eller linjenummer"
        openButton={false}
        loading={search.loading}
        readOnly={props.readOnly}
        options={search.results
          .filter((l) => !chosen.has(l.id))
          .map((line) => ({ value: line.id, line }))}
        filterOption={() => true}
        onQueryChange={(q) => setQuery(q ?? '')}
        onSelect={(id) => {
          const line = search.results.find((l) => l.id === id)
          if (line) add(line)
          setQuery('')
          setResetKey((k) => k + 1)
        }}
        renderValue={(_, option) => option?.line.name ?? ''}
        renderOption={({ line }) => (
          <Card as="button" padding={3} radius={2}>
            <Flex align="center" gap={3}>
              {line.publicCode && <Badge tone="primary">{line.publicCode}</Badge>}
              <Box flex={1}>
                <Stack gap={2}>
                  <Text weight="semibold">{line.name}</Text>
                  <Text size={1} muted>
                    {[line.authority?.name, line.id].filter(Boolean).join(' · ')}
                  </Text>
                </Stack>
              </Box>
            </Flex>
          </Card>
        )}
      />
      {error && (
        <Text size={1} muted>
          Kunne ikke hente forslag fra Entur: {error}
        </Text>
      )}
      {open.length > 0 && (
        <Card padding={3} radius={2} tone="primary" border>
          <Stack gap={3}>
            <Text size={1} weight="semibold">
              {chosen.size
                ? 'Flere linjer mellom endestoppene'
                : 'Forslag fra Entur – brukt automatisk til du velger selv'}
            </Text>
            {open.map((line) => (
              <Flex key={line.id} align="center" gap={3}>
                {line.publicCode && <Badge>{line.publicCode}</Badge>}
                <Box flex={1}>
                  <Text size={1}>
                    {line.name} <span style={{ opacity: 0.6 }}>({line.id})</span>
                  </Text>
                </Box>
                <Button
                  icon={AddIcon}
                  text="Legg til"
                  mode="ghost"
                  fontSize={1}
                  onClick={() => add(line)}
                  disabled={props.readOnly}
                />
              </Flex>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  )
}
