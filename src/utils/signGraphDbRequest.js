import { fromNodeProviderChain, fromTemporaryCredentials } from '@aws-sdk/credential-providers'
import { HttpRequest } from '@smithy/protocol-http'
import { SignatureV4 } from '@smithy/signature-v4'
import { Sha256 } from '@aws-crypto/sha256-js'

// Refresh assumed role credentials this long before they expire
const REFRESH_MARGIN_MS = 5 * 60 * 1000

let credentialProvider
let cachedCredentials
let pendingCredentials

/**
 * Returns AWS credentials for signing GraphDB requests. With graphdbRoleArn set, the read only
 * GraphDB role in the CMR account is assumed. Without it, the caller's own credentials are used.
 * Credentials are reused across invocations until they are about to expire.
 */
const getCredentials = async () => {
  const {
    AWS_REGION: region = 'us-east-1',
    graphdbRoleArn
  } = process.env

  if (!credentialProvider) {
    if (graphdbRoleArn) {
      credentialProvider = fromTemporaryCredentials({
        params: {
          RoleArn: graphdbRoleArn,
          RoleSessionName: 'cmr-graphql',
          DurationSeconds: 3600
        },
        clientConfig: { region }
      })
    } else {
      credentialProvider = fromNodeProviderChain()
    }
  }

  const { expiration } = cachedCredentials || {}
  const expiresSoon = expiration
    && expiration.getTime() - Date.now() < REFRESH_MARGIN_MS

  if (!cachedCredentials || expiresSoon) {
    // Requests that arrive together share one fetch, instead of each assuming the role
    if (!pendingCredentials) {
      pendingCredentials = credentialProvider()
        .then((credentials) => {
          cachedCredentials = credentials

          console.log(`Fetched GraphDB signing credentials [role: ${graphdbRoleArn || 'default credentials'}]`)

          return credentials
        })
        .finally(() => {
          pendingCredentials = undefined
        })
    }

    try {
      return await pendingCredentials
    } catch (error) {
      // Credentials that haven't expired still sign, and the next request tries the refresh again
      if (cachedCredentials?.expiration?.getTime() > Date.now()) {
        console.log(`Could not refresh GraphDB signing credentials, signing with the cached ones: ${error.message}`)

        return cachedCredentials
      }

      throw error
    }
  }

  return cachedCredentials
}

/**
 * Signs a POST request to Neptune with AWS Signature Version 4 and returns the headers to add
 * to the request
 * @param {Object} params
 * @param {String} params.url Full Neptune URL, e.g. https://<endpoint>:8182/gremlin
 * @param {String} params.body The exact string that will be sent, any other body breaks the signature
 */
export const signGraphDbRequest = async ({
  body,
  url
}) => {
  const { AWS_REGION: region = 'us-east-1' } = process.env

  const {
    hostname,
    pathname,
    port
  } = new URL(url)

  const signer = new SignatureV4({
    credentials: await getCredentials(),
    region,
    service: 'neptune-db',
    sha256: Sha256
  })

  const { headers } = await signer.sign(new HttpRequest({
    body,
    headers: {
      // Node sends host:port for non default ports, so the signed host has to match it
      host: port ? `${hostname}:${port}` : hostname
    },
    hostname,
    method: 'POST',
    path: pathname,
    port: port ? Number(port) : undefined,
    protocol: 'https:'
  }))

  return headers
}
