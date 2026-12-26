import { lookup } from 'node:dns/promises'
import type { LookupAddress } from 'node:dns'
import { isIP } from 'node:net'
import type { LookupFunction } from 'node:net'
import http from 'node:http'
import https from 'node:https'
import type { MonitorCheckResult } from '../types/monitor.js'

export type { MonitorCheckResult } from '../types/monitor.js'

const ipv4ToBigInt = (address: string) =>
  address
    .split('.')
    .reduce((result, part) => (result << 8n) | BigInt(Number(part)), 0n)

const isInIpv4Range = (address: bigint, network: bigint, prefix: number) => {
  const mask = (0xffffffffn << BigInt(32 - prefix)) & 0xffffffffn
  return (address & mask) === (network & mask)
}

const BLOCKED_IPV4_RANGES: readonly (readonly [string, number])[] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]
const BLOCKED_IPV4_NETWORKS = BLOCKED_IPV4_RANGES.map(
  ([network, prefix]) => [ipv4ToBigInt(network), prefix] as const,
)

const isPublicIpv4 = (address: string) => {
  const value = ipv4ToBigInt(address)
  return !BLOCKED_IPV4_NETWORKS.some(([network, prefix]) => isInIpv4Range(value, network, prefix))
}

const IPV6_SPECIAL_USE_RANGES = [
  [0x20010000000000000000000000000000n, 23],
  [0x20010db8000000000000000000000000n, 32],
  [0x20020000000000000000000000000000n, 16],
  [0x3fff0000000000000000000000000000n, 20],
] as const

const isInIpv6Range = (address: bigint, network: bigint, prefix: number) =>
  (address >> BigInt(128 - prefix)) === (network >> BigInt(128 - prefix))

const ipv6ToBigInt = (address: string) => {
  let normalized = address.toLowerCase().split('%')[0]
  const embeddedIpv4 = normalized.match(/(\d{1,3}(?:\.\d{1,3}){3})$/)?.[1]
  if (embeddedIpv4) {
    const octets = embeddedIpv4.split('.').map(Number)
    if (octets.some((octet) => octet > 255)) return null
    const firstGroup = ((octets[0] << 8) | octets[1]).toString(16)
    const secondGroup = ((octets[2] << 8) | octets[3]).toString(16)
    normalized = normalized.replace(embeddedIpv4, `${firstGroup}:${secondGroup}`)
  }
  const halves = normalized.split('::')
  const left = halves[0] ? halves[0].split(':') : []
  const right = halves[1] ? halves[1].split(':') : []
  const groups = halves.length === 2 ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left
  if (groups.length !== 8) return null
  return groups.reduce((result, group) => (result << 16n) | BigInt(`0x${group || '0'}`), 0n)
}

const isPublicIpv6 = (address: string) => {
  const value = ipv6ToBigInt(address)
  if (value === null) return false
  const globalUnicast = (value >> 125n) === 0b001n
  return (
    globalUnicast &&
    !IPV6_SPECIAL_USE_RANGES.some(([network, prefix]) =>
      isInIpv6Range(value, network, prefix),
    )
  )
}

export const isPublicAddress = (address: string) => {
  const family = isIP(address)
  return family === 4 ? isPublicIpv4(address) : family === 6 && isPublicIpv6(address)
}

const withDnsTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DNS lookup timed out')), timeoutMs)
    promise.then(
      (result) => {
        clearTimeout(timer)
        resolve(result)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })

export const resolvePublicAddresses = async (url: string) => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('Wpisz poprawny adres URL.')
  }

  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    !parsed.hostname
  ) {
    throw new Error('Dozwolone są wyłącznie publiczne adresy HTTP i HTTPS.')
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '')
  const family = isIP(hostname)
  const addresses = family
    ? [{ address: hostname, family }]
    : await withDnsTimeout(lookup(hostname, { all: true, verbatim: true }), 3000)

  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error('Adres musi wskazywać wyłącznie na publiczne adresy IP.')
  }

  return { parsed, addresses }
}

export const createPinnedLookup = (address: LookupAddress): LookupFunction =>
  (_hostname, options, callback) => {
    if (options.all) {
      callback(null, [address])
      return
    }

    callback(null, address.address, address.family)
  }

const requestOnce = async (url: URL): Promise<{
  statusCode: number
  responseTimeMs: number
  ssl: MonitorCheckResult['ssl']
  location: string | null
}> => {
  const { addresses } = await resolvePublicAddresses(url.toString())
  const address = addresses[0]
  const transport = url.protocol === 'https:' ? https : http
  const startedAt = Date.now()

  return new Promise((resolve, reject) => {
    const request = transport.request(
      url,
      {
        method: 'GET',
        timeout: 8000,
        headers: {
          'User-Agent': 'UptimeMonitor/1.0',
          Accept: '*/*',
        },
        ...(url.protocol === 'https:'
          ? {
              agent: false,
              rejectUnauthorized: false,
              servername: url.hostname,
            }
          : {}),
        lookup: createPinnedLookup(address),
      },
      (response) => {
        const tlsSocket =
          url.protocol === 'https:' ? (response.socket as import('node:tls').TLSSocket) : null
        const certificate =
          tlsSocket?.getPeerCertificate() ?? null
        const validTo = certificate?.valid_to ? new Date(certificate.valid_to) : null
        const validFrom = certificate?.valid_from ? new Date(certificate.valid_from) : null
        const daysRemaining = validTo
          ? Math.ceil((validTo.getTime() - Date.now()) / 86_400_000)
          : null
        response.destroy()
        resolve({
          statusCode: response.statusCode ?? 0,
          responseTimeMs: Date.now() - startedAt,
          location: response.headers.location ?? null,
          ssl:
            url.protocol === 'https:'
              ? {
                  valid: Boolean(
                    certificate &&
                      tlsSocket?.authorized &&
                      validTo &&
                      validFrom &&
                      validFrom.getTime() <= Date.now() &&
                      validTo.getTime() > Date.now(),
                  ),
                  expiresAt: validTo?.toISOString() ?? null,
                  daysRemaining,
                  error: tlsSocket?.authorizationError
                    ? String(tlsSocket.authorizationError)
                    : validTo
                      ? null
                      : 'Nie udało się odczytać certyfikatu SSL.',
                }
              : null,
        })
      },
    )

    request.on('timeout', () => request.destroy(new Error('Przekroczono limit czasu żądania.')))
    request.on('error', reject)
    request.end()
  })
}

export const checkMonitorUrl = async (input: string): Promise<MonitorCheckResult> => {
  const checkedAt = new Date().toISOString()
  const startedAt = Date.now()

  try {
    let url = new URL(input)
    let response: Awaited<ReturnType<typeof requestOnce>> | undefined
    for (let redirects = 0; redirects <= 5; redirects += 1) {
      response = await requestOnce(url)
      if (response.statusCode < 300 || response.statusCode >= 400 || !response.location) break
      if (redirects === 5) throw new Error('Przekroczono limit przekierowań.')
      url = new URL(response.location, url)
    }

    if (!response) throw new Error('Brak odpowiedzi serwera.')
    return {
      status: response.statusCode >= 200 && response.statusCode < 400 ? 'up' : 'down',
      checkedAt,
      responseTimeMs: Date.now() - startedAt,
      statusCode: response.statusCode,
      error:
        response.statusCode >= 400
          ? `Serwer zwrócił kod HTTP ${response.statusCode}.`
          : null,
      ssl: response.ssl,
    }
  } catch (error) {
    return {
      status: 'down',
      checkedAt,
      responseTimeMs: null,
      statusCode: null,
      error: error instanceof Error ? error.message : 'Nie udało się sprawdzić strony.',
      ssl: null,
    }
  }
}
