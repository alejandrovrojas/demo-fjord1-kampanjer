import { useEffect, useMemo, useState } from 'react'
import { useClient } from 'sanity'
import { useRouter } from 'sanity/router'
import type { UserViewComponent } from 'sanity/structure'
import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
  TextInput,
} from '@sanity/ui'
import { AddIcon } from '@sanity/icons/Add'
import { EditIcon } from '@sanity/icons/Edit'
import { LaunchIcon } from '@sanity/icons/Launch'
import { SearchIcon } from '@sanity/icons/Search'
import { legKey, type Leg } from '@fjord1/entur'
import { useRouteNetwork, type RouteEnturFields } from '../entur/use-route-network'
import { LAYOUT_LABELS, indexLegPages, publishedId, type LegPageSummary } from '../entur/legs'
import { PREVIEW_ORIGIN } from '../config/preview'

const LEG_PAGES_QUERY = `*[_type == "routeLeg" && route._ref == $routeId] | order(_createdAt asc){ _id, title, layout, bothDirections, leg }`

function useLegPages(routeId: string) {
  const client = useClient({ apiVersion: '2026-09-01' })
  const [pages, setPages] = useState<LegPageSummary[] | null>(null)
  useEffect(() => {
    const load = () =>
      client
        .fetch<LegPageSummary[]>(LEG_PAGES_QUERY, { routeId }, { perspective: 'drafts' })
        .then(setPages)
    load()
    let timer: ReturnType<typeof setTimeout> | undefined
    const subscription = client
      .listen(
        `*[_type == "routeLeg" && route._ref == $routeId]`,
        { routeId },
        { visibility: 'query', events: ['mutation'] },
      )
      .subscribe(() => {
        clearTimeout(timer)
        timer = setTimeout(load, 300)
      })
    return () => {
      clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [client, routeId])
  return pages
}

type RouteDoc = RouteEnturFields & { language?: string; slug?: { current?: string } }

/** "Strekningar" tab on a samband: every strekning Entur knows for it, and which ones have their own page. */
export const RouteLegsView: UserViewComponent = ({ document, documentId }) => {
  const route = document.displayed as RouteDoc
  const routeId = publishedId(documentId)
  const state = useRouteNetwork(route)
  const pages = useLegPages(routeId)
  const { navigateIntent } = useRouter()
  const [filter, setFilter] = useState('')

  const pageIndex = useMemo(() => indexLegPages(pages ?? []), [pages])
  const groups = useMemo(() => {
    if (state.status !== 'ready') return []
    const q = filter.trim().toLowerCase()
    const legs = state.network.legs.filter(
      (l) => !q || `${l.from.name} ${l.to.name}`.toLowerCase().includes(q),
    )
    return state.network.stops
      .map((stop) => ({ stop, legs: legs.filter((l) => l.from.id === stop.id) }))
      .filter((g) => g.legs.length)
  }, [state, filter])

  const path = route.slug?.current
  const previewHref = (leg: Leg) =>
    path && `${PREVIEW_ORIGIN}${path}?${new URLSearchParams({ from: leg.from.id, to: leg.to.id })}`
  const open = (id: string) => navigateIntent('edit', { id, type: 'routeLeg' })
  const create = (leg: Leg) =>
    navigateIntent('create', [
      { type: 'routeLeg', template: 'routeLeg-for-route' },
      {
        language: route.language ?? 'nn',
        routeId,
        fromId: leg.from.id,
        fromName: leg.from.name,
        toId: leg.to.id,
        toName: leg.to.name,
      },
    ])

  return (
    <Container width={2} padding={4}>
      <Stack gap={5}>
        <Stack gap={3}>
          <Heading size={2}>Strekninger</Heading>
          <Text size={1} muted>
            Alle strekninger på sambandet, hentet fra Entur. Uten egen side bruker strekningen
            innholdet til sambandet. Lag en strekningsside når én strekning trenger annet innhold eller
            et annet oppsett.
          </Text>
        </Stack>

        {pages && pages.length > 0 && (
          <Stack gap={2}>
            <Heading size={0} as="h3">
              Strekningssider ({pages.length})
            </Heading>
            {pages.map((page) => (
              <Card key={page._id} padding={3} radius={2} border>
                <Flex align="center" gap={3}>
                  <Box flex={1}>
                    <Stack gap={2}>
                      <Text weight="semibold">
                        {page.leg?.from?.name ?? '?'} {page.bothDirections ? '↔' : '→'}{' '}
                        {page.leg?.to?.name ?? '?'}
                      </Text>
                      {page.title && (
                        <Text size={1} muted>
                          {page.title}
                        </Text>
                      )}
                    </Stack>
                  </Box>
                  {page.layout && (
                    <Badge tone="primary">{LAYOUT_LABELS[page.layout] ?? page.layout}</Badge>
                  )}
                  <Button icon={EditIcon} text="Åpne" mode="ghost" onClick={() => open(page._id)} />
                </Flex>
              </Card>
            ))}
          </Stack>
        )}

        {state.status === 'loading' && (
          <Flex align="center" gap={2}>
            <Spinner muted />
            <Text size={1} muted>
              Henter strekninger fra Entur …
            </Text>
          </Flex>
        )}
        {state.status === 'error' && (
          <Card padding={3} radius={2} tone="caution" border>
            <Text size={1}>{state.message}</Text>
          </Card>
        )}

        {state.status === 'ready' && (
          <Stack gap={4}>
            <Flex gap={3} align="center" wrap="wrap">
              <Box flex={1} style={{ minWidth: 220 }}>
                <TextInput
                  icon={SearchIcon}
                  placeholder="Filtrer på stoppnamn"
                  value={filter}
                  onChange={(e) => setFilter(e.currentTarget.value)}
                />
              </Box>
              {state.network.lines.map((line) => (
                <Badge key={line.id} title={line.id}>
                  {line.publicCode ? `${line.publicCode} · ` : ''}
                  {line.name}
                </Badge>
              ))}
            </Flex>
            {state.autoDetected && (
              <Text size={1} muted>
                Linjene er funnet automatisk mellom endestoppene. Velg dem fast under «Rutedata →
                Entur-linjer» hvis sambandet har flere linjer.
              </Text>
            )}

            {groups.map(({ stop, legs }) => (
              <Stack key={stop.id} gap={2}>
                <Heading size={0} as="h3">
                  Fra {stop.name}
                </Heading>
                <Card radius={2} border>
                  <Stack>
                    {legs.map((leg, i) => {
                      const page = pageIndex.get(legKey(leg.from.id, leg.to.id))
                      const href = previewHref(leg)
                      return (
                        <Card key={leg.to.id} padding={2} paddingLeft={3} borderTop={i > 0}>
                          <Flex align="center" gap={2}>
                            <Box flex={1}>
                              <Text size={1}>→ {leg.to.name}</Text>
                            </Box>
                            {page && (
                              <Badge tone="positive">
                                {page.layout
                                  ? (LAYOUT_LABELS[page.layout] ?? 'Egen side')
                                  : 'Egen side'}
                              </Badge>
                            )}
                            {href && (
                              <Button
                                as="a"
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                icon={LaunchIcon}
                                mode="bleed"
                                fontSize={1}
                                title="Vis på nettsiden"
                              />
                            )}
                            {page ? (
                              <Button
                                icon={EditIcon}
                                text="Åpne"
                                mode="ghost"
                                fontSize={1}
                                onClick={() => open(page._id)}
                              />
                            ) : (
                              <Button
                                icon={AddIcon}
                                text="Lag side"
                                mode="ghost"
                                fontSize={1}
                                onClick={() => create(leg)}
                              />
                            )}
                          </Flex>
                        </Card>
                      )
                    })}
                  </Stack>
                </Card>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Container>
  )
}
