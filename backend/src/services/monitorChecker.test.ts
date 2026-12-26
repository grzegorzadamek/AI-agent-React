import { describe, expect, it } from 'vitest'
import {
  checkMonitorUrl,
  createPinnedLookup,
  isPublicAddress,
  resolvePublicAddresses,
} from './monitorChecker.js'

describe('pinned DNS lookup', () => {
  const lookup = createPinnedLookup({ address: '8.8.8.8', family: 4 })

  it('returns an address list when Node requests all DNS results', () => {
    lookup('example.com', { all: true }, (error, addresses) => {
      expect(error).toBeNull()
      expect(addresses).toEqual([{ address: '8.8.8.8', family: 4 }])
    })
  })

  it('returns a single address for the standard lookup callback', () => {
    lookup('example.com', {}, (error, address, family) => {
      expect(error).toBeNull()
      expect(address).toBe('8.8.8.8')
      expect(family).toBe(4)
    })
  })
})

describe('monitor URL validation', () => {
  it.each([
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.20.0.1',
    '192.168.1.1',
    '224.0.0.1',
    '::1',
    'fc00::1',
    'fe80::1',
    '2001::1',
    '2001:db8::1',
    '2002::1',
    '3fff::1',
    '::ffff:127.0.0.1',
  ])('rejects non-public IP address %s', (address) => {
    expect(isPublicAddress(address)).toBe(false)
  })

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])(
    'allows public IP address %s',
    (address) => {
      expect(isPublicAddress(address)).toBe(true)
    },
  )

  it.each(['http://127.0.0.1', 'https://[::1]', 'file:///etc/passwd'])(
    'rejects unsafe monitor URL %s',
    async (url) => {
      await expect(resolvePublicAddresses(url)).rejects.toThrow()
    },
  )

  it('returns a down check result for an unsafe URL without making a network request', async () => {
    const result = await checkMonitorUrl('http://127.0.0.1')
    expect(result).toMatchObject({
      status: 'down',
      statusCode: null,
      responseTimeMs: null,
    })
    expect(result.error).toContain('publiczne adresy IP')
  })
})
