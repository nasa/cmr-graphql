import { cmrIngest } from '../utils/cmrIngest'
import { mergeParams } from '../utils/mergeParams'
import { parseError } from '../utils/parseError'

const CONCEPT_TYPE = 'bulk-update/collections'

const VALID_COLLECTION_PROGRESS_VALUES = [
  'ACTIVE',
  'PLANNED',
  'COMPLETE',
  'DEPRECATED',
  'NOT PROVIDED',
  'PREPRINT',
  'INREVIEW',
  'SUPERSEDED'
]

// Map GraphQL enum values to CMR literal values
const COLLECTION_PROGRESS_ENUM_MAP = {
  NOT_PROVIDED: 'NOT PROVIDED'
}

const COLLECTION_PROGRESS_ALLOWED_UPDATE_TYPES = [
  'CLEAR_ALL_AND_REPLACE',
  'FIND_AND_REPLACE'
]

/**
 * Converts GraphQL enum value to CMR literal value
 * Most values pass through unchanged, but NOT_PROVIDED maps to 'NOT PROVIDED'
 * @param {String} value The GraphQL enum value
 * @returns {String} The CMR literal value
 */
const mapCollectionProgressValue = (value) => COLLECTION_PROGRESS_ENUM_MAP[value] || value

/**
 * Validates COLLECTION_PROGRESS update constraints
 * @param {String} updateField The field being updated
 * @param {String} updateType The type of update
 * @param {Object} findValue The find value for the update
 * @param {Object} updateValue The update value for the update
 * @throws {Error} If validation fails
 */
const validateCollectionProgressUpdate = (updateField, updateType, findValue, updateValue) => {
  if (updateField !== 'COLLECTION_PROGRESS') return

  // Validate update type is allowed
  if (!COLLECTION_PROGRESS_ALLOWED_UPDATE_TYPES.includes(updateType)) {
    throw new Error(
      `COLLECTION_PROGRESS bulk updates only support ${COLLECTION_PROGRESS_ALLOWED_UPDATE_TYPES.join(' and ')} update types. Received: ${updateType}`
    )
  }

  // Validate updateValue structure and content
  if (updateValue && typeof updateValue === 'object' && updateValue.CollectionProgress) {
    // Require string type before mapping to prevent type coercion attacks
    if (typeof updateValue.CollectionProgress !== 'string') {
      throw new Error(
        'CollectionProgress value must be a string (e.g., "ACTIVE" or "NOT_PROVIDED")'
      )
    }

    const mappedValue = mapCollectionProgressValue(updateValue.CollectionProgress)

    if (!VALID_COLLECTION_PROGRESS_VALUES.includes(mappedValue)) {
      throw new Error(
        `Invalid CollectionProgress value: "${updateValue.CollectionProgress}". Valid values are: ${VALID_COLLECTION_PROGRESS_VALUES.join(', ')}`
      )
    }
  } else {
    throw new Error(
      'updateValue for COLLECTION_PROGRESS must be a JSON object with a CollectionProgress key (e.g., {"CollectionProgress": "ACTIVE"})'
    )
  }

  // Validate findValue for FIND_AND_REPLACE
  if (updateType === 'FIND_AND_REPLACE') {
    if (findValue && typeof findValue === 'object' && findValue.CollectionProgress) {
      // Require string type before mapping to prevent type coercion attacks
      if (typeof findValue.CollectionProgress !== 'string') {
        throw new Error(
          'CollectionProgress value in findValue must be a string (e.g., "ACTIVE" or "NOT_PROVIDED")'
        )
      }

      const mappedValue = mapCollectionProgressValue(findValue.CollectionProgress)

      if (!VALID_COLLECTION_PROGRESS_VALUES.includes(mappedValue)) {
        throw new Error(
          `Invalid CollectionProgress value in findValue: "${findValue.CollectionProgress}". Valid values are: ${VALID_COLLECTION_PROGRESS_VALUES.join(', ')}`
        )
      }
    } else {
      throw new Error(
        'findValue for COLLECTION_PROGRESS FIND_AND_REPLACE must be a JSON object with a CollectionProgress key (e.g., {"CollectionProgress": "ACTIVE"})'
      )
    }
  }
}

/**
 * CMR returns `request-json-body` as a JSON-encoded string rather than a nested
 * object
 * @param {String} requestJsonBody The raw `request-json-body` value returned by CMR
 */
const parseRequestJsonBody = (requestJsonBody) => {
  if (typeof requestJsonBody !== 'string') return requestJsonBody

  try {
    return JSON.parse(requestJsonBody)
  } catch {
    return requestJsonBody
  }
}

/**
 * Formats a task summary returned from the bulk update status endpoint
 * @param {Object} task A task as returned by CMR
 */
const formatTask = (task) => {
  const {
    'created-at': createdAt,
    name,
    'request-json-body': requestJsonBody,
    status,
    'status-message': statusMessage,
    'task-id': taskId
  } = task

  return {
    createdAt,
    name,
    requestJsonBody: parseRequestJsonBody(requestJsonBody),
    status,
    statusMessage,
    taskId: `${taskId}`
  }
}

/**
 * Formats an individual collection's status as part of a bulk update task
 * @param {Object} collectionStatus A collection status as returned by CMR
 */
const formatCollectionStatus = (collectionStatus) => {
  const {
    'concept-id': conceptId,
    status,
    'status-message': statusMessage
  } = collectionStatus

  return {
    conceptId,
    status,
    statusMessage
  }
}

/**
 * Retrieve the status of every collection bulk update task for a provider
 * @param {Object} args GraphQL query parameters
 * @param {Object} context GraphQL context object
 */
export const fetchBulkUpdateCollectionTasks = async (args, context) => {
  const { headers } = context

  const { providerId } = mergeParams(args)

  try {
    const { data } = await cmrIngest({
      conceptType: CONCEPT_TYPE,
      headers,
      options: {
        method: 'GET',
        path: `ingest/providers/${encodeURIComponent(providerId)}/bulk-update/collections/status`
      }
    })

    const { tasks = [] } = data

    return {
      items: tasks.map(formatTask)
    }
  } catch (error) {
    return parseError(error, { reThrowError: true })
  }
}

/**
 * Retrieve the detailed status of a single collection bulk update task
 * @param {Object} args GraphQL query parameters
 * @param {Object} context GraphQL context object
 */
export const fetchBulkUpdateCollectionTask = async (args, context) => {
  const { headers } = context

  const { providerId, taskId } = mergeParams(args)

  try {
    const { data } = await cmrIngest({
      conceptType: CONCEPT_TYPE,
      headers,
      options: {
        method: 'GET',
        path: `ingest/providers/${encodeURIComponent(providerId)}/bulk-update/collections/status/${encodeURIComponent(taskId)}`
      }
    })

    const {
      'collection-statuses': collectionStatuses = [],
      'created-at': createdAt,
      name,
      'request-json-body': requestJsonBody,
      'status-message': statusMessage,
      'task-status': status
    } = data

    return {
      collectionStatuses: collectionStatuses.map(formatCollectionStatus),
      createdAt,
      name,
      requestJsonBody: parseRequestJsonBody(requestJsonBody),
      status,
      statusMessage,
      taskId
    }
  } catch (error) {
    return parseError(error, { reThrowError: true })
  }
}

/**
 * Initiate a bulk update of multiple collections belonging to a provider
 * @param {Object} args GraphQL mutation parameters
 * @param {Object} context GraphQL context object
 */
export const createBulkUpdateCollectionTask = async (args, context) => {
  const { headers } = context

  const {
    conceptIds,
    findValue,
    name,
    providerId,
    updateField,
    updateType,
    updateValue
  } = args

  try {
    // Validate COLLECTION_PROGRESS constraints
    validateCollectionProgressUpdate(updateField, updateType, findValue, updateValue)

    // Transform CollectionProgress enum values to CMR literal values
    let transformedFindValue = findValue
    let transformedUpdateValue = updateValue
    if (updateField === 'COLLECTION_PROGRESS') {
      if (findValue && findValue.CollectionProgress) {
        transformedFindValue = {
          ...findValue,
          CollectionProgress: mapCollectionProgressValue(findValue.CollectionProgress)
        }
      }

      if (updateValue && updateValue.CollectionProgress) {
        transformedUpdateValue = {
          ...updateValue,
          CollectionProgress: mapCollectionProgressValue(updateValue.CollectionProgress)
        }
      }
    }

    const data = {
      'concept-ids': conceptIds,
      'update-field': updateField,
      'update-type': updateType
    }

    if (name) data.name = name
    if (transformedFindValue) data['find-value'] = transformedFindValue
    if (transformedUpdateValue) data['update-value'] = transformedUpdateValue

    const { data: responseData } = await cmrIngest({
      conceptType: CONCEPT_TYPE,
      data,
      headers,
      options: {
        method: 'POST',
        path: `ingest/providers/${encodeURIComponent(providerId)}/bulk-update/collections`
      }
    })

    const { 'task-id': taskId } = responseData

    return {
      taskId: `${taskId}`
    }
  } catch (error) {
    return parseError(error, { reThrowError: true })
  }
}
