import nock from 'nock'

import {
  createBulkUpdateCollectionTask,
  fetchBulkUpdateCollectionTask,
  fetchBulkUpdateCollectionTasks
} from '../bulkUpdateCollection'

const context = {
  headers: {
    'Client-Id': 'eed-test-graphql',
    'CMR-Request-Id': 'abcd-1234-efgh-5678'
  }
}

describe('bulkUpdateCollection', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    vi.resetAllMocks()

    vi.restoreAllMocks()

    process.env = { ...OLD_ENV }

    process.env.cmrRootUrl = 'http://example-cmr.com'
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('fetchBulkUpdateCollectionTasks', () => {
    describe('when the request is successful', () => {
      test('returns the list of tasks', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT_2/bulk-update/collections/status')
          .reply(200, {
            tasks: [
              {
                'created-at': '2017-10-24T17:00:03.000Z',
                name: 'TEST NAME1',
                'task-id': 3,
                status: 'COMPLETE',
                'status-message': 'All collection updates completed successfully.',
                // CMR returns `request-json-body` as a JSON-encoded string, not a nested object
                'request-json-body': JSON.stringify({
                  'concept-ids': ['C12807-MMT_2'],
                  'update-type': 'FIND_AND_REMOVE',
                  'update-field': 'SCIENCE_KEYWORDS',
                  'find-value': { Category: 'EARTH SCIENCE' }
                })
              }
            ]
          })

        const response = await fetchBulkUpdateCollectionTasks({
          params: {
            providerId: 'MMT_2'
          }
        }, context)

        expect(response).toEqual({
          items: [
            {
              createdAt: '2017-10-24T17:00:03.000Z',
              name: 'TEST NAME1',
              requestJsonBody: {
                'concept-ids': ['C12807-MMT_2'],
                'update-type': 'FIND_AND_REMOVE',
                'update-field': 'SCIENCE_KEYWORDS',
                'find-value': { Category: 'EARTH SCIENCE' }
              },
              status: 'COMPLETE',
              statusMessage: 'All collection updates completed successfully.',
              taskId: '3'
            }
          ]
        })
      })
    })

    describe('when the request fails', () => {
      test('throws an error', async () => {
        nock(/example-cmr/)
          .get('/ingest/providers/MMT_2/bulk-update/collections/status')
          .reply(500, {
            errors: ['HTTP Error']
          }, {
            'cmr-request-id': 'abcd-1234-efgh-5678'
          })

        await expect(
          fetchBulkUpdateCollectionTasks({
            params: {
              providerId: 'MMT_2'
            }
          }, context)
        ).rejects.toThrow(Error)
      })
    })

    describe('when the response does not include tasks', () => {
      test('defaults items to an empty array', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT_2/bulk-update/collections/status')
          .reply(200, {})

        const response = await fetchBulkUpdateCollectionTasks({
          params: {
            providerId: 'MMT_2'
          }
        }, context)

        expect(response).toEqual({
          items: []
        })
      })
    })

    describe('when providerId needs URL encoding', () => {
      test('encodes providerId in the request path', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT%2F2/bulk-update/collections/status')
          .reply(200, { tasks: [] })

        const response = await fetchBulkUpdateCollectionTasks({
          params: {
            providerId: 'MMT/2'
          }
        }, context)

        expect(response).toEqual({ items: [] })
      })
    })

    describe('when request-json-body is not valid JSON', () => {
      test('returns the raw string unchanged', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT_2/bulk-update/collections/status')
          .reply(200, {
            tasks: [
              {
                'created-at': '2017-10-24T17:00:03.000Z',
                name: 'TEST NAME1',
                'task-id': 3,
                status: 'COMPLETE',
                'status-message': 'All collection updates completed successfully.',
                'request-json-body': 'not valid json'
              }
            ]
          })

        const response = await fetchBulkUpdateCollectionTasks({
          params: {
            providerId: 'MMT_2'
          }
        }, context)

        expect(response).toEqual({
          items: [
            {
              createdAt: '2017-10-24T17:00:03.000Z',
              name: 'TEST NAME1',
              requestJsonBody: 'not valid json',
              status: 'COMPLETE',
              statusMessage: 'All collection updates completed successfully.',
              taskId: '3'
            }
          ]
        })
      })
    })
  })

  describe('fetchBulkUpdateCollectionTask', () => {
    describe('when the request is successful', () => {
      test('returns the detailed task status', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT_2/bulk-update/collections/status/1641')
          .reply(200, {
            'created-at': '2017-10-24T17:00:03.000Z',
            name: 'TEST NAME',
            'task-status': 'COMPLETE',
            'status-message': 'Task completed with 1 FAILED and 1 UPDATED out of 2 total collection update(s).',
            // CMR returns `request-json-body` as a JSON-encoded string, not a nested object
            'request-json-body': JSON.stringify({
              'concept-ids': ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
              'update-type': 'FIND_AND_REMOVE',
              'update-field': 'SCIENCE_KEYWORDS',
              'find-value': { Category: 'EARTH SCIENCE' }
            }),
            'collection-statuses': [
              {
                'concept-id': 'C1200483944-MMT_2',
                status: 'UPDATED'
              },
              {
                'concept-id': 'C1200484122-MMT_2',
                status: 'FAILED',
                'status-message': 'Validation error'
              }
            ]
          })

        const response = await fetchBulkUpdateCollectionTask({
          params: {
            providerId: 'MMT_2',
            taskId: '1641'
          }
        }, context)

        expect(response).toEqual({
          taskId: '1641',
          name: 'TEST NAME',
          createdAt: '2017-10-24T17:00:03.000Z',
          status: 'COMPLETE',
          statusMessage: 'Task completed with 1 FAILED and 1 UPDATED out of 2 total collection update(s).',
          requestJsonBody: {
            'concept-ids': ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
            'update-type': 'FIND_AND_REMOVE',
            'update-field': 'SCIENCE_KEYWORDS',
            'find-value': { Category: 'EARTH SCIENCE' }
          },
          collectionStatuses: [
            {
              conceptId: 'C1200483944-MMT_2',
              status: 'UPDATED',
              statusMessage: undefined
            },
            {
              conceptId: 'C1200484122-MMT_2',
              status: 'FAILED',
              statusMessage: 'Validation error'
            }
          ]
        })
      })
    })

    describe('when the request fails', () => {
      test('throws an error', async () => {
        nock(/example-cmr/)
          .get('/ingest/providers/MMT_2/bulk-update/collections/status/1641')
          .reply(500, {
            errors: ['HTTP Error']
          }, {
            'cmr-request-id': 'abcd-1234-efgh-5678'
          })

        await expect(
          fetchBulkUpdateCollectionTask({
            params: {
              providerId: 'MMT_2',
              taskId: '1641'
            }
          }, context)
        ).rejects.toThrow(Error)
      })
    })

    describe('when collection-statuses is not included in the response', () => {
      test('defaults collectionStatuses to an empty array', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/ingest/providers/MMT_2/bulk-update/collections/status/1641')
          .reply(200, {
            'created-at': '2017-10-24T17:00:03.000Z',
            name: 'TEST NAME',
            'task-status': 'IN_PROGRESS',
            'status-message': 'Task is still in progress.',
            // CMR returns `request-json-body` as a JSON-encoded string, not a nested object
            'request-json-body': JSON.stringify({
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'FIND_AND_REMOVE',
              'update-field': 'SCIENCE_KEYWORDS'
            })
          })

        const response = await fetchBulkUpdateCollectionTask({
          params: {
            providerId: 'MMT_2',
            taskId: '1641'
          }
        }, context)

        expect(response).toEqual({
          taskId: '1641',
          name: 'TEST NAME',
          createdAt: '2017-10-24T17:00:03.000Z',
          status: 'IN_PROGRESS',
          statusMessage: 'Task is still in progress.',
          requestJsonBody: {
            'concept-ids': ['C1200483944-MMT_2'],
            'update-type': 'FIND_AND_REMOVE',
            'update-field': 'SCIENCE_KEYWORDS'
          },
          collectionStatuses: []
        })
      })
    })
  })

  describe('createBulkUpdateCollectionTask', () => {
    describe('when the request is successful', () => {
      describe('when removing a science keyword', () => {
        test('returns the new task id', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
              'update-type': 'FIND_AND_REMOVE',
              'update-field': 'SCIENCE_KEYWORDS',
              'find-value': {
                Category: 'EARTH SCIENCE',
                Topic: 'AGRICULTURE',
                Term: 'AGRICULTURAL AQUATIC SCIENCES',
                VariableLevel1: 'AQUACULTURE'
              }
            })
            .reply(200, {
              'task-id': 1641
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
            updateType: 'FIND_AND_REMOVE',
            updateField: 'SCIENCE_KEYWORDS',
            findValue: {
              Category: 'EARTH SCIENCE',
              Topic: 'AGRICULTURE',
              Term: 'AGRICULTURAL AQUATIC SCIENCES',
              VariableLevel1: 'AQUACULTURE'
            }
          }, context)

          expect(response).toEqual({
            taskId: '1641'
          })
        })
      })

      describe('when adding a science keyword with a task name', () => {
        test('returns the new task id', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
              name: 'Add back aquaculture keyword',
              'update-type': 'ADD_TO_EXISTING',
              'update-field': 'SCIENCE_KEYWORDS',
              'update-value': {
                Category: 'EARTH SCIENCE',
                Topic: 'AGRICULTURE',
                Term: 'AGRICULTURAL AQUATIC SCIENCES',
                VariableLevel1: 'AQUACULTURE'
              }
            })
            .reply(200, {
              'task-id': 1642
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2', 'C1200484122-MMT_2'],
            name: 'Add back aquaculture keyword',
            updateType: 'ADD_TO_EXISTING',
            updateField: 'SCIENCE_KEYWORDS',
            updateValue: {
              Category: 'EARTH SCIENCE',
              Topic: 'AGRICULTURE',
              Term: 'AGRICULTURAL AQUATIC SCIENCES',
              VariableLevel1: 'AQUACULTURE'
            }
          }, context)

          expect(response).toEqual({
            taskId: '1642'
          })
        })
      })

      describe('when adding multiple science keywords', () => {
        test('sends the update value as an array of science keywords', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'ADD_TO_EXISTING',
              'update-field': 'SCIENCE_KEYWORDS',
              'update-value': [
                {
                  Category: 'EARTH SCIENCE',
                  Topic: 'AGRICULTURE',
                  Term: 'AGRICULTURAL AQUATIC SCIENCES',
                  VariableLevel1: 'AQUACULTURE'
                },
                {
                  Category: 'EARTH SCIENCE',
                  Topic: 'ATMOSPHERE',
                  Term: 'ATMOSPHERIC TEMPERATURE'
                }
              ]
            })
            .reply(200, {
              'task-id': 1644
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'ADD_TO_EXISTING',
            updateField: 'SCIENCE_KEYWORDS',
            updateValue: [
              {
                Category: 'EARTH SCIENCE',
                Topic: 'AGRICULTURE',
                Term: 'AGRICULTURAL AQUATIC SCIENCES',
                VariableLevel1: 'AQUACULTURE'
              },
              {
                Category: 'EARTH SCIENCE',
                Topic: 'ATMOSPHERE',
                Term: 'ATMOSPHERIC TEMPERATURE'
              }
            ]
          }, context)

          expect(response).toEqual({
            taskId: '1644'
          })
        })
      })

      describe('when updating a platform with nested instruments', () => {
        test('preserves nested UMM field names in the CMR request', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'FIND_AND_UPDATE',
              'update-field': 'PLATFORMS',
              'find-value': {
                ShortName: 'TestPlatform'
              },
              'update-value': {
                ShortName: 'TestPlatform',
                Instruments: [
                  {
                    ShortName: 'TestInstrument'
                  }
                ]
              }
            })
            .reply(200, {
              'task-id': 1643
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'FIND_AND_UPDATE',
            updateField: 'PLATFORMS',
            findValue: {
              ShortName: 'TestPlatform'
            },
            updateValue: {
              ShortName: 'TestPlatform',
              Instruments: [
                {
                  ShortName: 'TestInstrument'
                }
              ]
            }
          }, context)

          expect(response).toEqual({
            taskId: '1643'
          })
        })
      })

      describe('when adding a related url', () => {
        test('returns the new task id', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'ADD_TO_EXISTING',
              'update-field': 'RELATED_URLS',
              'update-value': {
                URL: 'https://example.com',
                Type: 'GET DATA',
                URLContentType: 'DistributionURL'
              }
            })
            .reply(200, {
              'task-id': 1646
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'ADD_TO_EXISTING',
            updateField: 'RELATED_URLS',
            updateValue: {
              URL: 'https://example.com',
              Type: 'GET DATA',
              URLContentType: 'DistributionURL'
            }
          }, context)

          expect(response).toEqual({
            taskId: '1646'
          })
        })
      })
    })

    describe('when the request fails', () => {
      test('throws an error', async () => {
        nock(/example-cmr/)
          .post('/ingest/providers/MMT_2/bulk-update/collections')
          .reply(400, {
            errors: ['Invalid bulk update request']
          }, {
            'cmr-request-id': 'abcd-1234-efgh-5678'
          })

        await expect(
          createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'FIND_AND_REMOVE',
            updateField: 'SCIENCE_KEYWORDS',
            findValue: { Category: 'EARTH SCIENCE' }
          }, context)
        ).rejects.toThrow(Error)
      })
    })

    describe('when updating COLLECTION_PROGRESS', () => {
      describe('with CLEAR_ALL_AND_REPLACE update type', () => {
        test('returns the new task id', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'CLEAR_ALL_AND_REPLACE',
              'update-field': 'COLLECTION_PROGRESS',
              'update-value': {
                CollectionProgress: 'ACTIVE'
              }
            })
            .reply(200, {
              'task-id': 1645
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'CLEAR_ALL_AND_REPLACE',
            updateField: 'COLLECTION_PROGRESS',
            updateValue: {
              CollectionProgress: 'ACTIVE'
            }
          }, context)

          expect(response).toEqual({
            taskId: '1645'
          })
        })
      })

      describe('with FIND_AND_REPLACE update type', () => {
        test('returns the new task id', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .post('/ingest/providers/MMT_2/bulk-update/collections', {
              'concept-ids': ['C1200483944-MMT_2'],
              'update-type': 'FIND_AND_REPLACE',
              'update-field': 'COLLECTION_PROGRESS',
              'find-value': {
                CollectionProgress: 'PLANNED'
              },
              'update-value': {
                CollectionProgress: 'ACTIVE'
              }
            })
            .reply(200, {
              'task-id': 1646
            })

          const response = await createBulkUpdateCollectionTask({
            providerId: 'MMT_2',
            conceptIds: ['C1200483944-MMT_2'],
            updateType: 'FIND_AND_REPLACE',
            updateField: 'COLLECTION_PROGRESS',
            findValue: {
              CollectionProgress: 'PLANNED'
            },
            updateValue: {
              CollectionProgress: 'ACTIVE'
            }
          }, context)

          expect(response).toEqual({
            taskId: '1646'
          })
        })
      })

      describe('with invalid update type', () => {
        test('throws an error', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'FIND_AND_REMOVE',
              updateField: 'COLLECTION_PROGRESS',
              findValue: {
                CollectionProgress: 'ACTIVE'
              }
            }, context)
          ).rejects.toThrow(/COLLECTION_PROGRESS bulk updates only support CLEAR_ALL_AND_REPLACE and FIND_AND_REPLACE/)
        })
      })

      describe('with invalid CollectionProgress value in updateValue', () => {
        test('throws an error', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: 'INVALID_STATUS'
              }
            }, context)
          ).rejects.toThrow(/Invalid CollectionProgress value: "INVALID_STATUS"/)
        })
      })

      describe('with missing CollectionProgress key in updateValue', () => {
        test('throws an error', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                InvalidKey: 'ACTIVE'
              }
            }, context)
          ).rejects.toThrow(/updateValue for COLLECTION_PROGRESS must be a JSON object with a CollectionProgress key/)
        })
      })

      describe('with FIND_AND_REPLACE but missing findValue', () => {
        test('throws an error', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'FIND_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: 'ACTIVE'
              }
            }, context)
          ).rejects.toThrow(/findValue for COLLECTION_PROGRESS FIND_AND_REPLACE must be a JSON object with a CollectionProgress key/)
        })
      })

      describe('with FIND_AND_REPLACE and invalid findValue', () => {
        test('throws an error', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'FIND_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              findValue: {
                CollectionProgress: 'INVALID_VALUE'
              },
              updateValue: {
                CollectionProgress: 'ACTIVE'
              }
            }, context)
          ).rejects.toThrow(/Invalid CollectionProgress value in findValue/)
        })
      })

      describe('with valid enum values', () => {
        const graphqlValues = ['ACTIVE', 'PLANNED', 'COMPLETE', 'DEPRECATED', 'NOT_PROVIDED', 'PREPRINT', 'INREVIEW', 'SUPERSEDED']
        const cmrValues = ['ACTIVE', 'PLANNED', 'COMPLETE', 'DEPRECATED', 'NOT PROVIDED', 'PREPRINT', 'INREVIEW', 'SUPERSEDED']

        graphqlValues.forEach((graphqlValue, index) => {
          test(`accepts ${graphqlValue} as a valid CollectionProgress value`, async () => {
            const cmrValue = cmrValues[index]
            nock(/example-cmr/)
              .defaultReplyHeaders({
                'CMR-Took': 7,
                'CMR-Request-Id': 'abcd-1234-efgh-5678'
              })
              .post('/ingest/providers/MMT_2/bulk-update/collections', {
                'concept-ids': ['C1200483944-MMT_2'],
                'update-type': 'CLEAR_ALL_AND_REPLACE',
                'update-field': 'COLLECTION_PROGRESS',
                'update-value': {
                  CollectionProgress: cmrValue
                }
              })
              .reply(200, {
                'task-id': 1700 + index
              })

            const response = await createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: graphqlValue
              }
            }, context)

            expect(response.taskId).toBeDefined()
          })
        })
      })

      describe('with non-string CollectionProgress value in updateValue', () => {
        test('rejects array value', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: ['ACTIVE']
              }
            }, context)
          ).rejects.toThrow(/CollectionProgress value must be a string/)
        })

        test('rejects number value', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: 123
              }
            }, context)
          ).rejects.toThrow(/CollectionProgress value must be a string/)
        })

        test('rejects object value', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'CLEAR_ALL_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              updateValue: {
                CollectionProgress: { value: 'ACTIVE' }
              }
            }, context)
          ).rejects.toThrow(/CollectionProgress value must be a string/)
        })
      })

      describe('with non-string CollectionProgress value in findValue for FIND_AND_REPLACE', () => {
        test('rejects array value', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'FIND_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              findValue: {
                CollectionProgress: ['ACTIVE']
              },
              updateValue: {
                CollectionProgress: 'PLANNED'
              }
            }, context)
          ).rejects.toThrow(/CollectionProgress value in findValue must be a string/)
        })

        test('rejects number value', async () => {
          await expect(
            createBulkUpdateCollectionTask({
              providerId: 'MMT_2',
              conceptIds: ['C1200483944-MMT_2'],
              updateType: 'FIND_AND_REPLACE',
              updateField: 'COLLECTION_PROGRESS',
              findValue: {
                CollectionProgress: 456
              },
              updateValue: {
                CollectionProgress: 'PLANNED'
              }
            }, context)
          ).rejects.toThrow(/CollectionProgress value in findValue must be a string/)
        })
      })
    })
  })
})
