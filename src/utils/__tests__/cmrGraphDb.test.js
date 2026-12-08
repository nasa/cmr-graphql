import nock from 'nock'

import { cmrGraphDb } from '../cmrGraphDb'
import { downcaseKeys } from '../downcaseKeys'
import * as getUserPermittedGroups from '../getUserPermittedGroups'
import * as signGraphDbRequest from '../signGraphDbRequest'

describe('cmrGraphDb', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    vi.restoreAllMocks()

    process.env = { ...OLD_ENV }

    process.env.graphdbHost = 'http://example-graphdb.com'
    process.env.graphdbPort = '8182'
    process.env.graphdbPath = ''
    const getUserGroups = vi.spyOn(getUserPermittedGroups, 'getUserPermittedGroups')
    getUserGroups.mockImplementationOnce(() => (''))
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('when a graphdbPath is not used', () => {
    beforeEach(() => {
      process.env.graphdbPath = ''
    })

    test('queries cmr graphdb', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      nock(/example-graphdb/)
        .post(() => true)
        .reply(200, {
          mock: 'result'
        })

      const response = await cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })

      const { data, headers } = response

      const {
        'request-duration': requestDuration
      } = downcaseKeys(headers)

      expect(data).toEqual({
        mock: 'result'
      })

      // A lost start time shows up as hours
      expect(requestDuration).toBeLessThan(10000)

      expect(consoleMock).toBeCalledWith(
        `Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] completed external request in [observed: ${requestDuration} ms]`
      )
    })
  })

  describe('when a graphdbPath is used', () => {
    beforeEach(() => {
      process.env.graphdbPath = 'gremlin'
    })

    test('queries cmr graphdb', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      nock(/example-graphdb/)
        .post(() => true)
        .reply(200, {
          mock: 'result'
        })

      const response = await cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })

      const { data, headers } = response

      const {
        'request-duration': requestDuration
      } = downcaseKeys(headers)

      expect(data).toEqual({
        mock: 'result'
      })

      // A lost start time shows up as hours
      expect(requestDuration).toBeLessThan(10000)

      expect(consoleMock).toBeCalledWith(
        `Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] completed external request in [observed: ${requestDuration} ms]`
      )
    })
  })

  describe('when an error is returned', () => {
    test('throws an exception', async () => {
      nock(/example-graphdb/, {
        reqheaders: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        }
      })
        .post(() => true)
        .reply(500, {
          errors: ['HTTP Error']
        })

      const response = cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })

      await expect(response).rejects.toThrow()
    })

    test('logs the failure', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      nock(/example-graphdb/)
        .post(() => true)
        .reply(500, {
          errors: ['HTTP Error']
        })

      await expect(cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })).rejects.toThrow()

      expect(consoleMock).toBeCalledWith(
        'Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] failed [status: 500, code: undefined]: Request failed with status code 500'
      )
    })
  })

  describe('when Neptune denies the request', () => {
    test('logs the Neptune error code and message', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      nock(/example-graphdb/)
        .post(() => true)
        .reply(403, {
          code: 'AccessDeniedException',
          detailedMessage: 'Missing Authentication Token',
          requestId: 'mock-neptune-request-id'
        })

      await expect(cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })).rejects.toThrow()

      expect(consoleMock).toBeCalledWith(
        'Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] failed [status: 403, code: AccessDeniedException]: Missing Authentication Token'
      )
    })
  })

  describe('when the request does not reach Neptune', () => {
    test('logs the error message', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      nock(/example-graphdb/)
        .post(() => true)
        .replyWithError('connect ECONNREFUSED')

      await expect(cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })).rejects.toThrow()

      expect(consoleMock).toBeCalledWith(
        'Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] failed [status: undefined, code: undefined]: connect ECONNREFUSED'
      )
    })
  })

  describe('when graphdbIamAuth is true', () => {
    beforeEach(() => {
      process.env.graphdbIamAuth = 'true'
      process.env.graphdbPath = 'gremlin'
    })

    test('signs the request and sends the signed headers', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      const signMock = vi.spyOn(signGraphDbRequest, 'signGraphDbRequest').mockResolvedValue({
        authorization: 'AWS4-HMAC-SHA256 mock-authorization',
        host: 'example-graphdb.com:8182',
        'x-amz-content-sha256': 'mock-content-sha256',
        'x-amz-date': '20261208T000000Z',
        'x-amz-security-token': 'mock-session-token'
      })

      nock(/example-graphdb/, {
        reqheaders: {
          authorization: 'AWS4-HMAC-SHA256 mock-authorization',
          'Client-Id': 'eed-test-graphql',
          host: 'example-graphdb.com:8182',
          'x-amz-content-sha256': 'mock-content-sha256',
          'x-amz-date': '20261208T000000Z',
          'x-amz-security-token': 'mock-session-token'
        },
        // An array header is sent as duplicate keys, which Neptune rejects when IAM auth is on
        badheaders: ['request-startTime']
      })
        .post('/gremlin', 'mock query')
        .reply(200, {
          mock: 'result'
        })

      const { data } = await cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })

      expect(data).toEqual({
        mock: 'result'
      })

      expect(signMock).toHaveBeenCalledTimes(1)
      expect(signMock).toHaveBeenCalledWith({
        body: 'mock query',
        url: 'http://example-graphdb.com:8182/gremlin'
      })
    })
  })

  describe('when the request cannot be signed', () => {
    beforeEach(() => {
      process.env.graphdbIamAuth = 'true'
    })

    test('logs the error', async () => {
      const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      vi.spyOn(signGraphDbRequest, 'signGraphDbRequest').mockRejectedValue(new Error('Could not load credentials from any providers'))

      await expect(cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql',
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        },
        query: 'mock query'
      })).rejects.toThrow('Could not load credentials from any providers')

      expect(consoleMock).toHaveBeenCalledTimes(1)
      expect(consoleMock).toBeCalledWith(
        'Request abcd-1234-efgh-5678 from eed-test-graphql to [graphdb conceptId: C100000-EDSC] could not be signed: Could not load credentials from any providers'
      )
    })
  })

  describe('when graphdbIamAuth is not true', () => {
    test('does not sign the request', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => vi.fn())

      const signMock = vi.spyOn(signGraphDbRequest, 'signGraphDbRequest')

      nock(/example-graphdb/, {
        badheaders: ['authorization', 'x-amz-date', 'request-startTime']
      })
        .post(() => true)
        .reply(200, {
          mock: 'result'
        })

      const { data } = await cmrGraphDb({
        conceptId: 'C100000-EDSC',
        headers: {
          'Client-Id': 'eed-test-graphql'
        },
        query: 'mock query'
      })

      expect(data).toEqual({
        mock: 'result'
      })

      expect(signMock).toHaveBeenCalledTimes(0)
    })
  })
})
