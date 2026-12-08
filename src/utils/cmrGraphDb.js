import axios from 'axios'

import { downcaseKeys } from './downcaseKeys'
import { pickIgnoringCase } from './pickIgnoringCase'
import { signGraphDbRequest } from './signGraphDbRequest'

/**
 * Make a request to CMR GraphDB and return the promise. When graphdbIamAuth is 'true' the request
 * is signed with AWS Signature Version 4, which Neptune requires when IAM authentication is on.
 * @param {Object} params
 * @param {String} params.conceptId Concept ID that is being searched on.
 * @param {Object} params.headers Headers to send to CMR.
 * @param {String} params.query GraphDB query to search with.
 */
export const cmrGraphDb = async ({
  conceptId,
  headers,
  query
}) => {
  // Default headers
  const defaultHeaders = {}

  // Merge default headers into the provided headers and then pick out only permitted values
  const permittedHeaders = pickIgnoringCase({
    ...defaultHeaders,
    ...headers
  }, [
    'Accept',
    'Client-Id',
    'CMR-Request-Id'
  ])

  const {
    'client-id': clientId,
    'cmr-request-id': requestId
  } = downcaseKeys(permittedHeaders)

  const {
    graphdbHost,
    graphdbIamAuth,
    graphdbPath,
    graphdbPort
  } = process.env

  const url = `${graphdbHost}:${graphdbPort}${graphdbPath.trim().length > 0 ? `/${graphdbPath}` : ''}`

  let signedHeaders = {}

  if (graphdbIamAuth === 'true') {
    try {
      // The query is already a JSON string, so axios sends exactly the body that was signed
      signedHeaders = await signGraphDbRequest({
        body: query,
        url
      })
    } catch (error) {
      // Logged here, the request interceptors never see a failure before the request is made
      console.log(`Request ${requestId} from ${clientId} to [graphdb conceptId: ${conceptId}] could not be signed: ${error.message}`)

      throw error
    }
  }

  const requestConfiguration = {
    data: query,
    headers: {
      ...permittedHeaders,
      ...signedHeaders
    },
    method: 'POST',
    url
  }

  // Interceptors require an instance of axios
  const instance = axios.create()
  const { interceptors } = instance
  const {
    request: requestInterceptor,
    response: responseInterceptor
  } = interceptors

  // Intercept the request to inject timing information. The start time is kept on the config, not
  // in a header: an array header is sent as duplicate keys, which Neptune rejects with IAM auth on
  requestInterceptor.use((config) => {
    // eslint-disable-next-line no-param-reassign
    config.requestStartTime = process.hrtime()

    return config
  })

  responseInterceptor.use((response) => {
    // Determine total time to complete this request
    const start = response.config.requestStartTime
    const end = process.hrtime(start)
    const milliseconds = Math.round((end[0] * 1000) + (end[1] / 1000000))

    response.headers['request-duration'] = milliseconds

    console.log(`Request ${requestId} from ${clientId} to [graphdb conceptId: ${conceptId}] completed external request in [observed: ${milliseconds} ms]`)

    return response
  }, (error) => {
    // Log GraphDB failures here, GraphQL masks them as unknown errors in the response
    const { response = {} } = error
    const { data = {}, status } = response
    const { code, detailedMessage } = data

    console.log(`Request ${requestId} from ${clientId} to [graphdb conceptId: ${conceptId}] failed [status: ${status}, code: ${code}]: ${detailedMessage || error.message}`)

    return Promise.reject(error)
  })

  return instance.request(requestConfiguration)
}
