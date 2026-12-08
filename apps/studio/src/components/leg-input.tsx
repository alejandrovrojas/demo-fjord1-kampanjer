import { useEffect, useMemo, useState } from 'react'
import { set, unset, useClient, useFormValue, type ObjectInputProps } from 'sanity'
import { Button, Card, Flex, Grid, Label, Select, Spinner, Stack, Text } from '@sanity/ui'
import { SortIcon } from '@sanity/icons/Sort'
import { legKey, type EnturStop } from '@fjord1/entur'
import { useRouteNetwork, type RouteEnturFields } from '../entur/use-route-network'

type LegValue = { from?: { id?: string; name?: string }; to?: { id?: string; name?: string } }

const ROUTE_QUERY = `*[_id in [$id, "drafts." + $id]] | order(_updatedAt desc)[0]{ enturLines, from, to }`

/** Load the referenced samband (draft first, so newly chosen lines work before publishing). */
function useReferencedRoute(): RouteEnturFields | null | undefined {
  const ref = (useFormValue(['route']) as { _ref?: string } | undefined)?._ref
  const client = useClient({ apiVersion: '2026-09-01' })
  const [route, setRoute] = useState<RouteEnturFields | null | undefined>(undefined)
  useEffect(() => {
    if (!ref) return setRoute(null)
    let cancelled = false
    client
      .fetch<RouteEnturFields | null>(ROUTE_QUERY, { id: ref }, { perspective: 'raw' })
      .then((r) => !cancelled && setRoute(r))
    return () => {
      cancelled = true
    }
  }, [client, ref])
  return route
}

/** Pick a strekning from the samband's Entur network: "Frå" first, then the stops reachable from it. */
export function LegInput(props: ObjectInputProps) {
  const route = useReferencedRoute()
  const state = useRouteNetwork(route)
  const value = (props.value ?? {}) as LegValue
  const fromId = value.from?.id ?? ''
  const toId = value.to?.id ?? ''

  const { stops, destinations, known } = useMemo(() => {
    if (state.status !== 'ready')
      return { stops: [] as EnturStop[], destinations: [] as EnturStop[], known: new Set<string>() }
    const known = new Set(state.network.legs.map((l) => legKey(l.from.id, l.to.id)))
    const reachable = new Set(
      state.network.legs.filter((l) => l.from.id === fromId).map((l) => l.to.id),
    )
    return {
      stops: state.network.stops,
      destinations: state.network.stops.filter((s) => reachable.has(s.id)),
      known,
    }
  }, [state, fromId])

  const stopById = (id: string) => stops.find((s) => s.id === id)
  const write = (from?: EnturStop, to?: EnturStop) =>
    props.onChange(
      from
        ? set({
            _type: 'enturLeg',
            from: { _type: 'enturStop', id: from.id, name: from.name },
            ...(to && { to: { _type: 'enturStop', id: to.id, name: to.name } }),
          })
        : unset(),
    )

  if (route === undefined || state.status === 'loading') {
    return (
      <Flex align="center" gap={2} padding={2}>
        <Spinner muted />
        <Text size={1} muted>
          Henter strekninger fra Entur …
        </Text>
      </Flex>
    )
  }
  if (state.status === 'error') {
    return (
      <Stack gap={3}>
        <Card padding={3} radius={2} tone={route ? 'caution' : 'default'} border>
          <Text size={1}>
            {state.message}
            {route && ' Du kan fylle inn stopp-ID-ane manuelt under.'}
          </Text>
        </Card>
        {route && props.renderDefault(props)}
      </Stack>
    )
  }

  const unknownLeg = fromId && toId && !known.has(legKey(fromId, toId))
  return (
    <Stack gap={3}>
      <Grid gridTemplateColumns={[1, 1, 2]} gap={3}>
        <Stack gap={2}>
          <Label size={1}>Frå</Label>
          <Select
            value={fromId}
            disabled={props.readOnly}
            onChange={(e) => write(stopById(e.currentTarget.value), undefined)}
          >
            <option value="">Velg stopp …</option>
            {stops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Stack>
        <Stack gap={2}>
          <Label size={1}>Til</Label>
          <Select
            value={toId}
            disabled={props.readOnly || !fromId}
            onChange={(e) =>
              write(
                stopById(fromId),
                destinations.find((s) => s.id === e.currentTarget.value),
              )
            }
          >
            <option value="">{fromId ? 'Velg stopp …' : 'Velg «Fra» først'}</option>
            {destinations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Stack>
      </Grid>
      <Flex gap={2} align="center">
        <Button
          icon={SortIcon}
          text="Snu retning"
          mode="ghost"
          fontSize={1}
          disabled={props.readOnly || !fromId || !toId || !known.has(legKey(toId, fromId))}
          onClick={() => write(stopById(toId), stopById(fromId))}
        />
        {state.autoDetected && (
          <Text size={1} muted>
            Strekninger fra linjene Entur har mellom endestoppene til sambandet.
          </Text>
        )}
      </Flex>
      {unknownLeg && (
        <Card padding={3} radius={2} tone="caution" border>
          <Text size={1}>
            Entur har ikke (lenger) strekningen {value.from?.name} → {value.to?.name} på dette
            sambandet, så nettsiden har ingen avganger å vise her. Velg en annen strekning, eller sjekk
            Entur-linjene på sambandet.
          </Text>
        </Card>
      )}
    </Stack>
  )
}
