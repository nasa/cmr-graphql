import nock from 'nock'

import { buildContextValue, server } from './__mocks__/mockServer'

const contextValue = buildContextValue()

describe('Service', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    process.env = { ...OLD_ENV }

    process.env.cmrRootUrl = 'http://example-cmr.com'
    process.env.ummServiceVersion = '1.0.0'
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('Query', () => {
    test('all service fields', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Hits': 1,
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get(/services\.umm_json/)
        .reply(200, {
          items: [{
            meta: {
              'concept-id': 'S100000-EDSC',
              'native-id': 'test-guid',
              'association-details': {
                collections: [
                  {
                    data: '{"XYZ": "XYZ", "allow-regridding": true}',
                    'concept-id': 'C100000-EDSC'
                  }
                ]
              }
            },
            umm: {
              Description: 'Parturient Dolor Cras Aenean Dapibus',
              LongName: 'Parturient Egestas Lorem',
              Name: 'Parturient',
              RelatedURLs: [],
              ServiceOptions: {
                SupportedReformattings: [{
                  SupportedInputFormats: '',
                  SupportedOutputFormats: []
                }]
              },
              Type: 'Tristique',
              URL: {}
            }
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Hits': 2,
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/services.umm_json?all_revisions=true&concept_id=S100000-EDSC')
        .reply(200, {
          items: [{
            meta: {
              'concept-id': 'S100000-EDSC',
              'native-id': 'test-guid',
              'revision-id': '2'
            },
            umm: {
              Name: 'Cras mattis consectetur purus sit amet fermentum.'
            }
          }, {
            meta: {
              'concept-id': 'S100000-EDSC',
              'native-id': 'test-guid',
              'revision-id': '1'
            },
            umm: {
              Name: 'Cras mattis consectetur purus sit amet fermentum.'
            }
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          services {
            count
            items {
              associationDetails
              conceptId
              description
              longName
              name
              nativeId
              relatedUrls
              revisions {
                count
                items {
                  revisionId
                }
              }
              serviceOptions
              supportedReformattings
              type
              url
            }
          }
        }`
      }, {
        contextValue
      })

      const { data, errors } = response.body.singleResult

      expect(errors).toBeUndefined()

      expect(data).toEqual({
        services: {
          count: 1,
          items: [{
            associationDetails: {
              collections: [
                {
                  data: '{"XYZ": "XYZ", "allow-regridding": true}',
                  conceptId: 'C100000-EDSC'
                }]
            },
            conceptId: 'S100000-EDSC',
            description: 'Parturient Dolor Cras Aenean Dapibus',
            longName: 'Parturient Egestas Lorem',
            name: 'Parturient',
            nativeId: 'test-guid',
            relatedUrls: [],
            revisions: {
              count: 2,
              items: [
                {
                  revisionId: '2'
                },
                {
                  revisionId: '1'
                }
              ]
            },
            serviceOptions: {
              supportedReformattings: [{
                supportedInputFormats: '',
                supportedOutputFormats: []
              }]
            },
            supportedReformattings: [{
              supportedInputFormats: '',
              supportedOutputFormats: []
            }],
            type: 'Tristique',
            url: {}
          }]
        }
      })
    })

    test('services', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/services.json?page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'S100000-EDSC'
          }, {
            concept_id: 'S100001-EDSC'
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          services(params: { limit: 2 }) {
            items {
              conceptId
            }
          }
        }`
      }, {
        contextValue
      })

      const { data } = response.body.singleResult

      expect(data).toEqual({
        services: {
          items: [{
            conceptId: 'S100000-EDSC'
          }, {
            conceptId: 'S100001-EDSC'
          }]
        }
      })
    })

    describe('service', () => {
      describe('with results', () => {
        test('returns results', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .get('/search/services.json?concept_id=S100000-EDSC')
            .reply(200, {
              items: [{
                concept_id: 'S100000-EDSC'
              }]
            })

          const response = await server.executeOperation({
            variables: {},
            query: `{
              service(params: { conceptId: "S100000-EDSC" }) {
                conceptId
              }
            }`
          }, {
            contextValue
          })

          const { data } = response.body.singleResult

          expect(data).toEqual({
            service: {
              conceptId: 'S100000-EDSC'
            }
          })
        })
      })

      describe('with no results', () => {
        test('returns no results', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .get('/search/services.json?concept_id=S100000-EDSC')
            .reply(200, {
              items: []
            })

          const response = await server.executeOperation({
            variables: {},
            query: `{
              service(params: { conceptId: "S100000-EDSC" }) {
                conceptId
              }
            }`
          }, {
            contextValue
          })

          const { data } = response.body.singleResult

          expect(data).toEqual({
            service: null
          })
        })
      })
    })
  })

  describe('Mutation', () => {
    describe('restoreServiceRevision', () => {
      test('restores an old version of a service', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/services.umm_json?concept_id=S100000-EDSC&all_revisions=true')
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'S100000-EDSC',
                'native-id': '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
                'revision-id': 1
              },
              umm: {
                EntryTitle: 'Tortor Elit Fusce Quam Risus'
              }
            }, {
              meta: {
                'concept-id': 'S100000-EDSC',
                'native-id': '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
                'revision-id': 2
              },
              umm: {
                EntryTitle: 'Adipiscing Cras Etiam Venenatis'
              }
            }]
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .put('/ingest/providers/EDSC/services/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed')
          .reply(200, {
            'concept-id': 'S100000-EDSC',
            'revision-id': '3'
          })

        const response = await server.executeOperation({
          variables: {
            revisionId: '1',
            conceptId: 'S100000-EDSC'
          },
          query: `mutation RestoreServiceRevision (
              $conceptId: String!
              $revisionId: String!
            ) {
              restoreServiceRevision (
                conceptId: $conceptId
                revisionId: $revisionId
              ) {
                  conceptId
                  revisionId
                }
              }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          restoreServiceRevision: {
            conceptId: 'S100000-EDSC',
            revisionId: '3'
          }
        })
      })
    })

    describe('deleteService', () => {
      test('deletes a service', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .delete(/ingest\/providers\/EDSC\/services\/test-guid/)
          .reply(201, {
            'concept-id': 'S100000-EDSC',
            'revision-id': '1'
          })

        const response = await server.executeOperation({
          variables: {
            nativeId: 'test-guid',
            providerId: 'EDSC'
          },
          query: `mutation DeleteService (
            $providerId: String!
            $nativeId: String!
          ) {
            deleteService (
              providerId: $providerId
              nativeId: $nativeId
            ) {
                conceptId
                revisionId
              }
            }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult
        expect(data).toEqual({
          deleteService: {
            conceptId: 'S100000-EDSC',
            revisionId: '1'
          }
        })
      })
    })
  })

  describe('when there are variable associations in the service metadata', () => {
    test('queries for and returns variables', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get(/services\.json/)
        .reply(200, {
          items: [{
            concept_id: 'S100000-EDSC',
            association_details: {
              variables: [{ concept_id: 'V100000-EDSC' }, { concept_id: 'V100001-EDSC' }]
            }
          }, {
            concept_id: 'S100001-EDSC',
            association_details: {
              variables: [{ concept_id: 'V100002-EDSC' }, { concept_id: 'V100003-EDSC' }]
            }
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/variables.json?concept_id[]=V100000-EDSC&concept_id[]=V100001-EDSC&page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'V100000-EDSC'
          }, {
            concept_id: 'V100001-EDSC'
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/variables.json?concept_id[]=V100002-EDSC&concept_id[]=V100003-EDSC&page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'V100002-EDSC'
          }, {
            concept_id: 'V100003-EDSC'
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          services {
            items {
              conceptId
              variables {
                items {
                  conceptId
                }
              }
            }
          }
        }`
      }, {
        contextValue
      })

      const { data } = response.body.singleResult

      expect(data).toEqual({
        services: {
          items: [{
            conceptId: 'S100000-EDSC',
            variables: {
              items: [{
                conceptId: 'V100000-EDSC'
              }, {
                conceptId: 'V100001-EDSC'
              }]
            }
          }, {
            conceptId: 'S100001-EDSC',
            variables: {
              items: [{
                conceptId: 'V100002-EDSC'
              }, {
                conceptId: 'V100003-EDSC'
              }]
            }
          }]
        }
      })
    })
  })

  describe('when there are no variable associations in the service metadata', () => {
    test('queries for and does not return any variables', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get(/services\.json/)
        .reply(200, {
          items: [{
            concept_id: 'S100000-EDSC'
          }, {
            concept_id: 'S100001-EDSC'
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/variables.json?concept_id[]=V100000-EDSC&concept_id[]=V100001-EDSC&page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'V100000-EDSC'
          }, {
            concept_id: 'V100001-EDSC'
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/variables.json?concept_id[]=V100002-EDSC&concept_id[]=V100003-EDSC&page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'V100002-EDSC'
          }, {
            concept_id: 'V100003-EDSC'
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          services {
            items {
              conceptId
              variables {
                items {
                  conceptId
                }
              }
            }
          }
        }`
      }, {
        contextValue
      })

      const { data } = response.body.singleResult

      expect(data).toEqual({
        services: {
          items: [{
            conceptId: 'S100000-EDSC',
            variables: {
              items: []
            }
          }, {
            conceptId: 'S100001-EDSC',
            variables: {
              items: []
            }
          }]
        }
      })
    })
  })

  describe('Service', () => {
    describe('collections', () => {
      test('returns collections when querying a published record', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/services\.json/)
          .reply(200, {
            items: [{
              concept_id: 'S100000-EDSC'
            }, {
              concept_id: 'S100001-EDSC'
            }]
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/collections.json?page_size=20&service_concept_id=S100000-EDSC')
          .reply(200, {
            feed: {
              entry: [{
                id: 'C100000-EDSC'
              }, {
                id: 'C100001-EDSC'
              }]
            }
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/collections.json?page_size=20&service_concept_id=S100001-EDSC')
          .reply(200, {
            feed: {
              entry: [{
                id: 'C100002-EDSC'
              }, {
                id: 'C100003-EDSC'
              }]
            }
          })

        const response = await server.executeOperation({
          variables: {},
          query: `{
            services {
              items {
                conceptId
                collections {
                  items {
                    conceptId
                  }
                }
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          services: {
            items: [{
              conceptId: 'S100000-EDSC',
              collections: {
                items: [{
                  conceptId: 'C100000-EDSC'
                }, {
                  conceptId: 'C100001-EDSC'
                }]
              }
            }, {
              conceptId: 'S100001-EDSC',
              collections: {
                items: [{
                  conceptId: 'C100002-EDSC'
                }, {
                  conceptId: 'C100003-EDSC'
                }]
              }
            }]
          }
        })
      })

      test('returns null when querying a draft', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Hits': 2,
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/service-drafts\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'SD100000-EDSC'
              },
              umm: {}
            }, {
              meta: {
                'concept-id': 'SD100001-EDSC'
              },
              umm: {}
            }]
          })

        const response = await server.executeOperation({
          variables: {
            params: {
              conceptType: 'Service'
            }
          },
          query: `query Drafts($params: DraftsInput) {
            drafts(params: $params) {
              items {
                previewMetadata {
                  ... on Service {
                    collections {
                      count
                    }
                  }
                }
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          drafts: {
            items: [{
              previewMetadata: {
                collections: null
              }
            }, {
              previewMetadata: {
                collections: null
              }
            }]
          }
        })
      })
    })

    describe('variables', () => {
      test('returns variables when querying a published record', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/services\.json/)
          .reply(200, {
            items: [{
              concept_id: 'S100000-EDSC',
              association_details: {
                variables: [{
                  concept_id: 'V100000-EDSC'
                }, {
                  concept_id: 'V100001-EDSC'
                }]
              }
            }]
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/variables.json?concept_id[]=V100000-EDSC&concept_id[]=V100001-EDSC&page_size=2')
          .reply(200, {
            items: [{
              concept_id: 'V100000-EDSC'
            }, {
              concept_id: 'V100001-EDSC'
            }]
          })

        const response = await server.executeOperation({
          variables: {},
          query: `{
            services {
              items {
                conceptId
                variables {
                  items {
                    conceptId
                  }
                }
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          services: {
            items: [{
              conceptId: 'S100000-EDSC',
              variables: {
                items: [{
                  conceptId: 'V100000-EDSC'
                }, {
                  conceptId: 'V100001-EDSC'
                }]
              }
            }]
          }
        })
      })

      test('returns null when querying a draft', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Hits': 2,
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/service-drafts\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'SD100000-EDSC'
              },
              umm: {}
            }, {
              meta: {
                'concept-id': 'SD100001-EDSC'
              },
              umm: {}
            }]
          })

        const response = await server.executeOperation({
          variables: {
            params: {
              conceptType: 'Service'
            }
          },
          query: `query Drafts($params: DraftsInput) {
            drafts(params: $params) {
              items {
                previewMetadata {
                  ... on Service {
                    variables {
                      count
                    }
                  }
                }
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          drafts: {
            items: [{
              previewMetadata: {
                variables: null
              }
            }, {
              previewMetadata: {
                variables: null
              }
            }]
          }
        })
      })
    })

    describe('maxItemsPerOrder', () => {
      test('returns the maxItemsPerOrder for ECHO ORDERS service types', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Hits': 1,
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/services\.json/)
          .reply(200, {
            items: [{
              concept_id: 'S100000-EDSC',
              provider_id: 'mockProvider',
              association_details: {
                collections: [{
                  data: {
                    order_option: 'OO100000-EDSC'
                  },
                  concept_id: 'C100000-EDSC'
                }]
              }
            }]
          })
          .get(/services\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'S100000-EDSC'
              },
              umm: {
                Type: 'ECHO ORDERS'
              }
            }]
          })
          .post(/ordering\/api/)
          .reply(200, {
            data: {
              maxItemsPerOrder: 2000
            }
          })

        const response = await server.executeOperation({
          variables: {},
          query: `{
            services {
              items {
                conceptId
                maxItemsPerOrder
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          services: {
            items: [{
              conceptId: 'S100000-EDSC',
              maxItemsPerOrder: 2000
            }]
          }
        })
      })

      test('returns null for maxItemsPerOrder for non ECHO ORDERS service types', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Hits': 1,
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/services\.json/)
          .reply(200, {
            items: [{
              concept_id: 'S100000-EDSC',
              provider_id: 'mockProvider',
              association_details: {
                collections: [{
                  data: {
                    order_option: 'OO100000-EDSC'
                  },
                  concept_id: 'C100000-EDSC'
                }]
              }
            }]
          })
          .get(/services\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'S100000-EDSC'
              },
              umm: {
                Type: 'ESI'
              }
            }]
          })

        const response = await server.executeOperation({
          variables: {},
          query: `{
            services {
              items {
                conceptId
                maxItemsPerOrder
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          services: {
            items: [{
              conceptId: 'S100000-EDSC',
              maxItemsPerOrder: null
            }]
          }
        })
      })

      test('returns null when querying a draft', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Hits': 2,
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/service-drafts\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'SD100000-EDSC'
              },
              umm: {}
            }, {
              meta: {
                'concept-id': 'SD100001-EDSC'
              },
              umm: {}
            }]
          })

        const response = await server.executeOperation({
          variables: {
            params: {
              conceptType: 'Service'
            }
          },
          query: `query Drafts($params: DraftsInput) {
            drafts(params: $params) {
              items {
                previewMetadata {
                  ... on Service {
                    maxItemsPerOrder
                  }
                }
              }
            }
          }`
        }, {
          contextValue
        })

        const { data } = response.body.singleResult

        expect(data).toEqual({
          drafts: {
            items: [{
              previewMetadata: {
                maxItemsPerOrder: null
              }
            }, {
              previewMetadata: {
                maxItemsPerOrder: null
              }
            }]
          }
        })
      })
    })
  })
})
