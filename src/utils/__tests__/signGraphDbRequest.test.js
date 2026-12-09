import { fromNodeProviderChain, fromTemporaryCredentials } from '@aws-sdk/credential-providers'

vi.mock('@aws-sdk/credential-providers', () => ({
  fromNodeProviderChain: vi.fn(),
  fromTemporaryCredentials: vi.fn()
}))

const url = 'https://example-graphdb.com:8182/gremlin'
const body = JSON.stringify({ gremlin: 'g.V().limit(1)' })

// Worked out separately with botocore's SigV4Auth for the same request, credentials and time
const expectedHeaders = {
  authorization: 'AWS4-HMAC-SHA256 Credential=MOCKACCESSKEYID/20261208/us-west-2/neptune-db/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date;x-amz-security-token, Signature=9b966a73c32557d9105aebb3af506ae901ba9b223a228dd03a0f447a3b66d6eb',
  host: 'example-graphdb.com:8182',
  'x-amz-content-sha256': '402f9dd712016ef96695858b061532cdb66a100dfa3b0ea73aa61867f60499ac',
  'x-amz-date': '20261208T000000Z',
  'x-amz-security-token': 'mock-session-token'
}

describe('signGraphDbRequest', () => {
  const OLD_ENV = process.env

  let provider
  let signGraphDbRequest

  beforeEach(async () => {
    vi.resetAllMocks()

    vi.restoreAllMocks()

    process.env = { ...OLD_ENV }
    process.env.AWS_REGION = 'us-west-2'

    vi.setSystemTime(new Date('2026-12-08T00:00:00Z'))

    provider = vi.fn().mockResolvedValue({
      accessKeyId: 'MOCKACCESSKEYID',
      secretAccessKey: 'mock-secret-access-key',
      sessionToken: 'mock-session-token',
      expiration: new Date('2026-12-08T01:00:00Z')
    })

    fromTemporaryCredentials.mockReturnValue(provider)
    fromNodeProviderChain.mockReturnValue(provider)

    // A fresh module each time, so no credentials are cached from another test
    vi.resetModules()
    signGraphDbRequest = (await import('../signGraphDbRequest')).signGraphDbRequest
  })

  afterEach(() => {
    vi.useRealTimers()

    process.env = OLD_ENV
  })

  describe('when graphdbRoleArn is set', () => {
    beforeEach(() => {
      process.env.graphdbRoleArn = 'arn:aws:iam::123456789012:role/graphdb-graphql-read-test'
    })

    test('assumes the role and signs the request for neptune-db', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(headers).toEqual(expectedHeaders)

      expect(fromTemporaryCredentials).toHaveBeenCalledTimes(1)
      expect(fromTemporaryCredentials).toHaveBeenCalledWith({
        params: {
          RoleArn: 'arn:aws:iam::123456789012:role/graphdb-graphql-read-test',
          RoleSessionName: 'cmr-graphql',
          DurationSeconds: 3600
        },
        clientConfig: {
          region: 'us-west-2',
          requestHandler: {
            connectionTimeout: 2000,
            requestTimeout: 3000,
            throwOnRequestTimeout: true
          }
        }
      })

      expect(fromNodeProviderChain).not.toHaveBeenCalled()

      expect(consoleMock).toHaveBeenCalledTimes(1)
      expect(consoleMock).toHaveBeenCalledWith('Fetched GraphDB signing credentials [role: arn:aws:iam::123456789012:role/graphdb-graphql-read-test]')
    })

    test('reuses the credentials until they are about to expire', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      await signGraphDbRequest({
        body,
        url
      })

      await signGraphDbRequest({
        body,
        url
      })

      expect(fromTemporaryCredentials).toHaveBeenCalledTimes(1)
      expect(provider).toHaveBeenCalledTimes(1)
    })

    test('shares one credential fetch between requests that arrive together', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      const signed = await Promise.all([
        signGraphDbRequest({
          body,
          url
        }),
        signGraphDbRequest({
          body,
          url
        })
      ])

      expect(signed).toEqual([expectedHeaders, expectedHeaders])

      expect(provider).toHaveBeenCalledTimes(1)
      expect(consoleMock).toHaveBeenCalledTimes(1)
    })

    test('fetches the credentials again after a failed fetch', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      provider.mockRejectedValueOnce(new Error('Access denied'))

      await expect(signGraphDbRequest({
        body,
        url
      })).rejects.toThrow('Access denied')

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(headers).toEqual(expectedHeaders)
      expect(provider).toHaveBeenCalledTimes(2)
    })

    test('signs with the cached credentials when a refresh fails before they expire', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      provider.mockResolvedValueOnce({
        accessKeyId: 'MOCKACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key',
        sessionToken: 'mock-session-token',
        expiration: new Date('2026-12-08T00:04:00Z')
      })

      provider.mockRejectedValueOnce(new Error('Rate exceeded'))

      await signGraphDbRequest({
        body,
        url
      })

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(headers).toEqual(expectedHeaders)
      expect(provider).toHaveBeenCalledTimes(2)

      await vi.waitFor(() => {
        expect(consoleMock).toHaveBeenCalledWith('Could not refresh GraphDB signing credentials, signing with the cached ones: Rate exceeded')
      })
    })

    test('refreshes credentials that are about to expire without holding up requests', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      provider.mockResolvedValueOnce({
        accessKeyId: 'EXPIRINGACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key',
        sessionToken: 'mock-session-token',
        expiration: new Date('2026-12-08T00:04:00Z')
      })

      let finishRefresh
      provider.mockReturnValueOnce(new Promise((resolve) => {
        finishRefresh = resolve
      }))

      await signGraphDbRequest({
        body,
        url
      })

      const { authorization } = await signGraphDbRequest({
        body,
        url
      })

      expect(authorization).toContain('Credential=EXPIRINGACCESSKEYID/')

      finishRefresh({
        accessKeyId: 'MOCKACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key',
        sessionToken: 'mock-session-token',
        expiration: new Date('2026-12-08T01:00:00Z')
      })

      await vi.waitFor(async () => {
        expect(await signGraphDbRequest({
          body,
          url
        })).toEqual(expectedHeaders)
      })

      expect(provider).toHaveBeenCalledTimes(2)
    })

    test('fails when a refresh fails after the cached credentials have expired', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      await signGraphDbRequest({
        body,
        url
      })

      vi.setSystemTime(new Date('2026-12-08T01:00:01Z'))

      provider.mockRejectedValueOnce(new Error('Rate exceeded'))

      await expect(signGraphDbRequest({
        body,
        url
      })).rejects.toThrow('Rate exceeded')
    })
  })

  describe('when graphdbRoleArn is not set', () => {
    test('signs with the default credentials', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(headers).toEqual(expectedHeaders)

      expect(fromNodeProviderChain).toHaveBeenCalledTimes(1)
      expect(fromTemporaryCredentials).not.toHaveBeenCalled()

      expect(consoleMock).toHaveBeenCalledWith('Fetched GraphDB signing credentials [role: default credentials]')
    })
  })

  describe('when AWS_REGION is not set', () => {
    test('signs for us-east-1', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      delete process.env.AWS_REGION

      const { authorization } = await signGraphDbRequest({
        body,
        url
      })

      expect(authorization).toContain('Credential=MOCKACCESSKEYID/20261208/us-east-1/neptune-db/aws4_request')
    })
  })

  describe('when the credentials have no expiration', () => {
    test('reuses them', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      provider.mockResolvedValue({
        accessKeyId: 'MOCKACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key'
      })

      await signGraphDbRequest({
        body,
        url
      })

      await signGraphDbRequest({
        body,
        url
      })

      expect(provider).toHaveBeenCalledTimes(1)
    })
  })
})
