import { ORIGIN, USER_AGENT } from './config.ts'

type Rule = { allow: boolean; pattern: RegExp }

/** Minimal robots.txt parser supporting `*` wildcards and `$` anchors for `User-agent: *`. */
export async function loadRobots(): Promise<(pathname: string) => boolean> {
  const res = await fetch(`${ORIGIN}/robots.txt`, { headers: { 'user-agent': USER_AGENT } })
  const text = res.ok ? await res.text() : ''
  const rules: Rule[] = []
  let applies = false

  for (const raw of text.split('\n')) {
    const line = raw.split('#')[0]!.trim()
    const [key, ...rest] = line.split(':')
    const value = rest.join(':').trim()
    if (!key) continue
    const k = key.toLowerCase()
    if (k === 'user-agent') applies = value === '*'
    else if (applies && (k === 'disallow' || k === 'allow') && value) {
      const source = value
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\\\$$/, '$')
      rules.push({ allow: k === 'allow', pattern: new RegExp(`^${source}`) })
    }
  }

  return (pathname) => {
    const match = rules
      .filter((r) => r.pattern.test(pathname))
      .sort((a, b) => b.pattern.source.length - a.pattern.source.length)[0]
    return match ? match.allow : true
  }
}
