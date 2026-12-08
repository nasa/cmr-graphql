import { fromNodeProviderChain, fromTemporaryCredentials } from '@aws-sdk/credential-providers'

import { resetGraphDbCredentials, signGraphDbRequest } from '../signGraphDbRequest'

vi.mock('@aws-sdk/credential-providers', () => ({
  fromNodeProviderChain: vi.fn(),
  fromTemporaryCredentials: vi.fn()
}))

const url = 'https://example-graphdb.com:8182/gremlin'
const body = JSON.stringify({ gremlin: 'g.V().limit(1)' })

describe('signGraphDbRequest', () => {
  const OLD_ENV = process.env

  let provider

  beforeEach(() => {
    process.env = { ...OLD_ENV }
    process.env.AWS_REGION = 'us-east-1'

    resetGraphDbCredentials()
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

    provider = vi.fn().mockResolvedValue({
      accessKeyId: 'MOCKACCESSKEYID',
      secretAccessKey: 'mock-secret-access-key',
      sessionToken: 'mock-session-token',
      expiration: new Date(Date.now() + (60 * 60 * 1000))
    })

    fromTemporaryCredentials.mockReturnValue(provider)
    fromNodeProviderChain.mockReturnValue(provider)
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('when graphdbRoleArn is set', () => {
    beforeEach(() => {
      process.env.graphdbRoleArn = 'arn:aws:iam::123456789012:role/graphdb-graphql-read-test'
    })

    test('assumes the role and signs the request for neptune-db', async () => {
      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(fromTemporaryCredentials).toHaveBeenCalledTimes(1)
      expect(fromTemporaryCredentials).toHaveBeenCalledWith({
        params: {
          RoleArn: 'arn:aws:iam::123456789012:role/graphdb-graphql-read-test',
          RoleSessionName: 'cmr-graphql',
          DurationSeconds: 3600
        },
        clientConfig: { region: 'us-east-1' }
      })

      expect(fromNodeProviderChain).toHaveBeenCalledTimes(0)

      expect(headers.host).toEqual('example-graphdb.com:8182')
      expect(headers['x-amz-security-token']).toEqual('mock-session-token')
      expect(headers['x-amz-date']).toMatch(/^\d{8}T\d{6}Z$/)
      expect(headers.authorization).toMatch(
        /^AWS4-HMAC-SHA256 Credential=MOCKACCESSKEYID\/\d{8}\/us-east-1\/neptune-db\/aws4_request, SignedHeaders=[^,]*host[^,]*, Signature=[0-9a-f]{64}$/
      )

      expect(console.log).toBeCalledWith('Fetched GraphDB signing credentials [role: arn:aws:iam::123456789012:role/graphdb-graphql-read-test]')
    })

    test('signs a different body with a different signature', async () => {
      const first = await signGraphDbRequest({
        body,
        url
      })
      const second = await signGraphDbRequest({
        body: JSON.stringify({ gremlin: 'g.V().limit(2)' }),
        url
      })

      const signatureOf = ({ authorization }) => authorization.split('Signature=')[1]

      expect(signatureOf(first)).not.toEqual(signatureOf(second))
    })

    test('reuses the credentials until they are about to expire', async () => {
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

    test('fetches new credentials when the cached ones are about to expire', async () => {
      provider.mockResolvedValueOnce({
        accessKeyId: 'EXPIRINGACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key',
        sessionToken: 'mock-session-token',
        expiration: new Date(Date.now() + (60 * 1000))
      })

      await signGraphDbRequest({
        body,
        url
      })

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(provider).toHaveBeenCalledTimes(2)
      expect(headers.authorization).toContain('Credential=MOCKACCESSKEYID/')
    })
  })

  describe('when graphdbRoleArn is not set', () => {
    test('signs with the default credentials', async () => {
      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(fromNodeProviderChain).toHaveBeenCalledTimes(1)
      expect(fromTemporaryCredentials).toHaveBeenCalledTimes(0)

      expect(headers.authorization).toContain('/us-east-1/neptune-db/aws4_request')

      expect(console.log).toBeCalledWith('Fetched GraphDB signing credentials [role: default credentials]')
    })
  })

  describe('when AWS_REGION is not set', () => {
    test('signs for us-east-1', async () => {
      delete process.env.AWS_REGION

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(headers.authorization).toContain('/us-east-1/neptune-db/aws4_request')
    })
  })

  describe('when the url has no port', () => {
    test('signs the host without a port', async () => {
      const headers = await signGraphDbRequest({
        body,
        url: 'https://example-graphdb.com/gremlin'
      })

      expect(headers.host).toEqual('example-graphdb.com')
    })
  })

  describe('when the credentials have no expiration', () => {
    test('reuses them', async () => {
      provider.mockResolvedValue({
        accessKeyId: 'MOCKACCESSKEYID',
        secretAccessKey: 'mock-secret-access-key'
      })

      await signGraphDbRequest({
        body,
        url
      })

      const headers = await signGraphDbRequest({
        body,
        url
      })

      expect(provider).toHaveBeenCalledTimes(1)
      expect(headers['x-amz-security-token']).toBeUndefined()
    })
  })
})
