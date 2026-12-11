import { parseResolveInfo } from 'graphql-parse-resolve-info'

import { handlePagingParams } from '../utils/handlePagingParams'
import { isDraftConceptId } from '../utils/isDraftConceptId'

export default {
  Query: {
    services: async (source, args, context, info) => {
      const { dataSources } = context

      return dataSources.serviceSourceFetch(
        handlePagingParams(args),
        context,
        parseResolveInfo(info)
      )
    },
    service: async (source, args, context, info) => {
      const { dataSources } = context

      const result = await dataSources.serviceSourceFetch(args, context, parseResolveInfo(info))

      const [firstResult] = result

      return firstResult
    }
  },

  Mutation: {
    restoreServiceRevision: async (source, args, context, info) => {
      const { dataSources } = context

      return dataSources.serviceSourceRestoreRevision(
        handlePagingParams(args),
        context,
        parseResolveInfo(info)
      )
    },

    deleteService: async (source, args, context, info) => {
      const { dataSources } = context

      return dataSources.serviceSourceDelete(
        handlePagingParams(args),
        context,
        parseResolveInfo(info)
      )
    }
  },

  Service: {
    revisions: async (source, args, context, info) => {
      const { dataSources } = context

      const { conceptId } = source

      return dataSources.serviceSourceFetch(
        {
          conceptId,
          allRevisions: true
        },
        context,
        parseResolveInfo(info)
      )
    },

    collections: async (source, args, context, info) => {
      const { dataSources } = context

      // Pull out parent collection id to provide to the granules endpoint because cmr requires it
      const {
        conceptId
      } = source

      // If the concept being returned is a draft, there will be no associations,
      // return null to avoid an extra call to CMR
      if (isDraftConceptId(conceptId, 'service')) return null

      const requestedParams = handlePagingParams({
        serviceConceptId: conceptId,
        ...args
      })

      return dataSources.collectionSourceFetch(requestedParams, context, parseResolveInfo(info))
    },
    variables: async (source, args, context, info) => {
      const {
        associationDetails = {},
        conceptId
      } = source

      // If the concept being returned is a draft, there will be no associations,
      // return null to avoid an extra call to CMR
      if (isDraftConceptId(conceptId, 'service')) return null

      const { dataSources } = context

      const { variables = [] } = associationDetails

      const variableConceptIds = variables.map(
        ({ conceptId: variableConceptId }) => variableConceptId
      )

      if (!variables.length) {
        return {
          count: 0,
          items: []
        }
      }

      return dataSources.variableSourceFetch({
        conceptId: variableConceptIds,
        ...handlePagingParams(args, variables.length)
      }, context, parseResolveInfo(info))
    },
    maxItemsPerOrder: async (source, args, context) => {
      const {
        conceptId,
        providerId,
        type
      } = source

      // If the concept being returned is a draft, there will be no associations,
      // return null to avoid an extra call to CMR
      if (isDraftConceptId(conceptId, 'service')) return null

      if (type !== 'ECHO ORDERS') return null

      // Fetch the maxItemsPerOrder from cmr-ordering
      const { dataSources } = context

      return dataSources.maxItemsPerOrderSource({ providerId }, context)
    }
  }
}
