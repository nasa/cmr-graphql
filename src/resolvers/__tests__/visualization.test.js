import nock from 'nock'

import { buildContextValue, server } from './__mocks__/mockServer'

const contextValue = buildContextValue()

describe('Visualization', () => {
  const OLD_ENV = process.env

  beforeEach(() => {
    process.env = { ...OLD_ENV }

    process.env.cmrRootUrl = 'http://example-cmr.com'
  })

  afterEach(() => {
    process.env = OLD_ENV
  })

  describe('Query', () => {
    test('all visualization fields', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Hits': 1,
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get(/visualizations\.json/)
        .reply(200, {
          hits: 1,
          took: 9,
          items: [
            {
              concept_id: 'VIS100000-EDSC',
              revision_id: 3,
              provider_id: 'EDSC',
              native_id: 'tiles',
              name: 'MODIS_Terra_Corrected_Reflectance_TrueColor',
              id: 'MODIS_Terra_CorrectedReflectance_TrueColor',
              associations: {},
              association_details: {}
            }
          ]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Hits': 1,
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get(/visualizations\.umm_json/)
        .reply(200, {
          items: [{
            meta: {
              'revision-id': 3,
              deleted: false,
              'provider-id': 'EDSC',
              'user-id': 'ECHO_SYS',
              associations: {},
              'native-id': 'tiles',
              'association-details': {},
              'concept-id': 'VIS100000-EDSC',
              'revision-date': '2025-03-18VIS19:22:44.814Z',
              'concept-type': 'visualization'
            },
            umm: {
              ConceptIds: [
                {
                  Type: 'STD',
                  Value: 'C1000000001-EARTHDATA',
                  DataCenter: 'MODAPS',
                  ShortName: 'MODIS_Terra_CorrectedReflectance',
                  Title: 'MODIS/Terra Corrected Reflectance True Color',
                  Version: '6.1'
                }
              ],
              SpatialExtent: {
                GranuleSpatialRepresentation: 'GEODETIC',
                HorizontalSpatialDomain: {
                  Geometry: {
                    CoordinateSystem: 'GEODETIC',
                    BoundingRectangles: [
                      {
                        WestBoundingCoordinate: -180,
                        NorthBoundingCoordinate: 90,
                        EastBoundingCoordinate: 180,
                        SouthBoundingCoordinate: -90
                      }
                    ]
                  }
                }
              },
              VisualizationType: 'tiles',
              Title: 'FOO UPDATE MODIS Terra Corrected Reflectance (True Color)',
              ScienceKeywords: [
                {
                  Category: 'EARTH SCIENCE',
                  Topic: 'SPECTRAL/ENGINEERING',
                  Term: 'VISIBLE WAVELENGTHS',
                  VariableLevel1: 'REFLECTANCE',
                  DetailedVariable: 'foo'
                },
                {
                  Category: 'EARTH SCIENCE',
                  Topic: 'ATMOSPHERIC OPTICS',
                  Term: 'ATMOSPHERIC TRANSMITTANCE',
                  VariableLevel1: 'ATMOSPHERIC TRANSPARENCY'
                }
              ],
              TemporalExtents: [
                {
                  RangeDateTimes: [
                    {
                      BeginningDateTime: '2002-05-01T00:00:00Z',
                      EndingDateTime: '2023-12-31T23:59:59Z'
                    }
                  ],
                  EndsAtPresentFlag: true
                }
              ],
              Specification: {
                ProductIdentification: {
                  InternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  StandardOrNRTExternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  BestAvailableExternalIdentifier: 'MODIS_Terra_CorrectedReflectance',
                  GIBSTitle: 'Corrected Reflectance (True Color)',
                  WorldviewTitle: 'Corrected Reflectance (True Color)',
                  WorldviewSubtitle: 'Terra / MODIS'
                },
                ProductMetadata: {
                  ParameterUnits: ['N/A'],
                  InternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  SourceDatasets: [
                    'C1000000001-EARTHDATA'
                  ],
                  TemporalCoverage: '2002-05-01/P1D',
                  RepresentingDatasets: [
                    'C1000000001-EARTHDATA'
                  ],
                  OrbitDirection: [
                    'descending'
                  ],
                  Measurement: 'Corrected Reflectance',
                  ScienceParameters: [
                    'reflectance'
                  ],
                  AscendingOrDescending: 'Both',
                  Daynight: 'Day',
                  NativeSpatialCoverage: [
                    -90,
                    -180,
                    90,
                    180
                  ],
                  UpdateInterval: 180,
                  OrbitTracks: [
                    'OrbitTracks_Terra_Descending'
                  ],
                  LayerPeriod: 'Daily',
                  Ongoing: true,
                  WGS84SpatialCoverage: [
                    -90,
                    -180,
                    90,
                    180
                  ],
                  GranuleOrComposite: 'Granule',
                  ColorMap: 'MODIS_Corrected_Reflectance_TrueColor',
                  DataDayBreak: '00:00:00Z',
                  VisualizationLatency: '4 hours',
                  RetentionPeriod: 365
                }
              },
              Generation: {
                BrowseImage: {
                  VariableName: 'reflectance',
                  SourceCRS: 'EPSG:4326',
                  OutputCRS: 'EPSG:4326',
                  ColormapURL: 'https://gibs.earthdata.nasa.gov/colormaps',
                  QualityFlagVariableName: 'quality_flag',
                  QualityFlagFiltering: 'quality_flag == 0',
                  ScaleExtent: {
                    x: {
                      min: -180,
                      max: 180
                    },
                    y: {
                      min: -90,
                      max: 90
                    }
                  },
                  ScaleSize: {
                    x: 0.01,
                    y: 0.01
                  },
                  InterpolationMethod: 'nearest',
                  OutputHeight: 1800,
                  OutputWidth: 3600,
                  OutputFormat: 'image/png',
                  Services: ['S1000000001-EDSC'],
                  BandRecombination: [1, 4, 3]
                },
                MRF: {
                  SourceProjection: 'EPSG:4326',
                  SourceResolution: 'Native',
                  SourceFormat: 'GeoTIFF',
                  SourceColorModel: 'Full-Color RGB',
                  SourceCoverage: 'Granule',
                  OutputProjection: 'EPSG:4326',
                  OutputResolution: '250m',
                  OutputFormat: 'JPEG'
                }
              },
              Description: 'MODIS Terra Corrected Reflectance True Color imagery shows land surface, ocean and atmospheric features by combining three different channels (bands) of the sensor data. The image has been enhanced through processing, including atmospheric correction for aerosols, to improve the visual depiction of the land surface while maintaining realistic colors.',
              Subtitle: 'Terra / MODIS',
              Name: 'MODIS_Terra_Corrected_Reflectance_TrueColor',
              Identifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
              MetadataSpecification: {
                URL: 'https://cdn.earthdata.nasa.gov/umm/visualization/v1.1.0',
                Name: 'Visualization',
                Version: '1.1.0'
              }
            }
          }]
        })

      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Hits': 2,
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/visualizations.umm_json?all_revisions=true&concept_id=VIS100000-EDSC')
        .reply(200, {
          items: [{
            meta: {
              'concept-id': 'VIS100000-EDSC',
              'native-id': 'test-guid',
              'revision-id': '2',
              'user-id': 'test user'
            },
            umm: {
              Name: 'Cras mattis consectetur purus sit amet fermentum.'
            }
          }, {
            meta: {
              'concept-id': 'VIS100000-EDSC',
              'native-id': 'test-guid',
              'revision-id': '1',
              'user-id': 'test user'
            },
            umm: {
              Name: 'Cras mattis consectetur purus sit amet fermentum.'
            }
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          visualizations {
            count
            items {
              conceptId
              conceptIds
              description
              generation
              identifier
              metadataSpecification
              name
              nativeId
              providerId
              revisionDate
              revisionId
              revisions {
                count
                items {
                  revisionId
                  userId
                }
              }
              scienceKeywords
              spatialExtent
              specification
              subtitle
              temporalExtents
              title
              ummMetadata
              visualizationType
              collections {
                count
              }
            }
          }
        }`
      }, {
        contextValue
      })

      const { data, errors } = response.body.singleResult

      expect(errors).toBeUndefined()

      expect(data).toEqual({
        visualizations: {
          count: 1,
          items: [{
            conceptId: 'VIS100000-EDSC',
            conceptIds: [{
              type: 'STD',
              value: 'C1000000001-EARTHDATA',
              dataCenter: 'MODAPS',
              shortName: 'MODIS_Terra_CorrectedReflectance',
              title: 'MODIS/Terra Corrected Reflectance True Color',
              version: '6.1'
            }],
            description: 'MODIS Terra Corrected Reflectance True Color imagery shows land surface, ocean and atmospheric features by combining three different channels (bands) of the sensor data. The image has been enhanced through processing, including atmospheric correction for aerosols, to improve the visual depiction of the land surface while maintaining realistic colors.',
            generation: {
              browseImage: {
                variableName: 'reflectance',
                sourceCrs: 'EPSG:4326',
                outputCrs: 'EPSG:4326',
                colormapUrl: 'https://gibs.earthdata.nasa.gov/colormaps',
                qualityFlagVariableName: 'quality_flag',
                qualityFlagFiltering: 'quality_flag == 0',
                scaleExtent: {
                  x: {
                    min: -180,
                    max: 180
                  },
                  y: {
                    min: -90,
                    max: 90
                  }
                },
                scaleSize: {
                  x: 0.01,
                  y: 0.01
                },
                interpolationMethod: 'nearest',
                outputHeight: 1800,
                outputWidth: 3600,
                outputFormat: 'image/png',
                services: ['S1000000001-EDSC'],
                bandRecombination: [1, 4, 3]
              },
              mrf: {
                sourceProjection: 'EPSG:4326',
                sourceResolution: 'Native',
                sourceFormat: 'GeoTIFF',
                sourceColorModel: 'Full-Color RGB',
                sourceCoverage: 'Granule',
                outputProjection: 'EPSG:4326',
                outputResolution: '250m',
                outputFormat: 'JPEG'
              }
            },
            identifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
            metadataSpecification: {
              url: 'https://cdn.earthdata.nasa.gov/umm/visualization/v1.1.0',
              name: 'Visualization',
              version: '1.1.0'
            },
            name: 'MODIS_Terra_Corrected_Reflectance_TrueColor',
            nativeId: 'tiles',
            providerId: 'EDSC',
            revisionDate: '2025-03-18VIS19:22:44.814Z',
            revisionId: '3',
            revisions: {
              count: 2,
              items: [{
                revisionId: '2',
                userId: 'test user'
              }, {
                revisionId: '1',
                userId: 'test user'
              }]
            },
            scienceKeywords: [
              {
                category: 'EARTH SCIENCE',
                topic: 'SPECTRAL/ENGINEERING',
                term: 'VISIBLE WAVELENGTHS',
                variableLevel1: 'REFLECTANCE',
                detailedVariable: 'foo'
              },
              {
                category: 'EARTH SCIENCE',
                topic: 'ATMOSPHERIC OPTICS',
                term: 'ATMOSPHERIC TRANSMITTANCE',
                variableLevel1: 'ATMOSPHERIC TRANSPARENCY'
              }
            ],
            spatialExtent: {
              granuleSpatialRepresentation: 'GEODETIC',
              horizontalSpatialDomain: {
                geometry: {
                  coordinateSystem: 'GEODETIC',
                  boundingRectangles: [{
                    westBoundingCoordinate: -180,
                    northBoundingCoordinate: 90,
                    eastBoundingCoordinate: 180,
                    southBoundingCoordinate: -90
                  }]
                }
              }
            },
            specification: {
              productIdentification: {
                internalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                standardOrNrtExternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                bestAvailableExternalIdentifier: 'MODIS_Terra_CorrectedReflectance',
                gibsTitle: 'Corrected Reflectance (True Color)',
                worldviewTitle: 'Corrected Reflectance (True Color)',
                worldviewSubtitle: 'Terra / MODIS'
              },
              productMetadata: {
                parameterUnits: ['N/A'],
                internalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                sourceDatasets: ['C1000000001-EARTHDATA'],
                temporalCoverage: '2002-05-01/P1D',
                representingDatasets: ['C1000000001-EARTHDATA'],
                orbitDirection: ['descending'],
                measurement: 'Corrected Reflectance',
                scienceParameters: ['reflectance'],
                ascendingOrDescending: 'Both',
                daynight: 'Day',
                nativeSpatialCoverage: [-90, -180, 90, 180],
                updateInterval: 180,
                orbitTracks: ['OrbitTracks_Terra_Descending'],
                layerPeriod: 'Daily',
                ongoing: true,
                wgs84SpatialCoverage: [-90, -180, 90, 180],
                granuleOrComposite: 'Granule',
                colorMap: 'MODIS_Corrected_Reflectance_TrueColor',
                dataDayBreak: '00:00:00Z',
                visualizationLatency: '4 hours',
                retentionPeriod: 365
              }
            },
            subtitle: 'Terra / MODIS',
            temporalExtents: [{
              rangeDateTimes: [{
                beginningDateTime: '2002-05-01T00:00:00Z',
                endingDateTime: '2023-12-31T23:59:59Z'
              }],
              endsAtPresentFlag: true
            }],
            title: 'FOO UPDATE MODIS Terra Corrected Reflectance (True Color)',
            ummMetadata: {
              ConceptIds: [{
                Type: 'STD',
                Value: 'C1000000001-EARTHDATA',
                DataCenter: 'MODAPS',
                ShortName: 'MODIS_Terra_CorrectedReflectance',
                Title: 'MODIS/Terra Corrected Reflectance True Color',
                Version: '6.1'
              }],
              SpatialExtent: {
                GranuleSpatialRepresentation: 'GEODETIC',
                HorizontalSpatialDomain: {
                  Geometry: {
                    CoordinateSystem: 'GEODETIC',
                    BoundingRectangles: [{
                      WestBoundingCoordinate: -180,
                      NorthBoundingCoordinate: 90,
                      EastBoundingCoordinate: 180,
                      SouthBoundingCoordinate: -90
                    }]
                  }
                }
              },
              VisualizationType: 'tiles',
              Title: 'FOO UPDATE MODIS Terra Corrected Reflectance (True Color)',
              ScienceKeywords: [{
                Category: 'EARTH SCIENCE',
                Topic: 'SPECTRAL/ENGINEERING',
                Term: 'VISIBLE WAVELENGTHS',
                VariableLevel1: 'REFLECTANCE',
                DetailedVariable: 'foo'
              }, {
                Category: 'EARTH SCIENCE',
                Topic: 'ATMOSPHERIC OPTICS',
                Term: 'ATMOSPHERIC TRANSMITTANCE',
                VariableLevel1: 'ATMOSPHERIC TRANSPARENCY'
              }],
              TemporalExtents: [{
                RangeDateTimes: [{
                  BeginningDateTime: '2002-05-01T00:00:00Z',
                  EndingDateTime: '2023-12-31T23:59:59Z'
                }],
                EndsAtPresentFlag: true
              }],
              Specification: {
                ProductIdentification: {
                  InternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  StandardOrNRTExternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  BestAvailableExternalIdentifier: 'MODIS_Terra_CorrectedReflectance',
                  GIBSTitle: 'Corrected Reflectance (True Color)',
                  WorldviewTitle: 'Corrected Reflectance (True Color)',
                  WorldviewSubtitle: 'Terra / MODIS'
                },
                ProductMetadata: {
                  ParameterUnits: ['N/A'],
                  InternalIdentifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
                  SourceDatasets: ['C1000000001-EARTHDATA'],
                  TemporalCoverage: '2002-05-01/P1D',
                  RepresentingDatasets: ['C1000000001-EARTHDATA'],
                  OrbitDirection: ['descending'],
                  Measurement: 'Corrected Reflectance',
                  ScienceParameters: ['reflectance'],
                  AscendingOrDescending: 'Both',
                  Daynight: 'Day',
                  NativeSpatialCoverage: [-90, -180, 90, 180],
                  UpdateInterval: 180,
                  OrbitTracks: ['OrbitTracks_Terra_Descending'],
                  LayerPeriod: 'Daily',
                  Ongoing: true,
                  WGS84SpatialCoverage: [-90, -180, 90, 180],
                  GranuleOrComposite: 'Granule',
                  ColorMap: 'MODIS_Corrected_Reflectance_TrueColor',
                  DataDayBreak: '00:00:00Z',
                  VisualizationLatency: '4 hours',
                  RetentionPeriod: 365
                }
              },
              Generation: {
                BrowseImage: {
                  VariableName: 'reflectance',
                  SourceCRS: 'EPSG:4326',
                  OutputCRS: 'EPSG:4326',
                  ColormapURL: 'https://gibs.earthdata.nasa.gov/colormaps',
                  QualityFlagVariableName: 'quality_flag',
                  QualityFlagFiltering: 'quality_flag == 0',
                  ScaleExtent: {
                    x: {
                      min: -180,
                      max: 180
                    },
                    y: {
                      min: -90,
                      max: 90
                    }
                  },
                  ScaleSize: {
                    x: 0.01,
                    y: 0.01
                  },
                  InterpolationMethod: 'nearest',
                  OutputHeight: 1800,
                  OutputWidth: 3600,
                  OutputFormat: 'image/png',
                  Services: ['S1000000001-EDSC'],
                  BandRecombination: [1, 4, 3]
                },
                MRF: {
                  SourceProjection: 'EPSG:4326',
                  SourceResolution: 'Native',
                  SourceFormat: 'GeoTIFF',
                  SourceColorModel: 'Full-Color RGB',
                  SourceCoverage: 'Granule',
                  OutputProjection: 'EPSG:4326',
                  OutputResolution: '250m',
                  OutputFormat: 'JPEG'
                }
              },
              Description: 'MODIS Terra Corrected Reflectance True Color imagery shows land surface, ocean and atmospheric features by combining three different channels (bands) of the sensor data. The image has been enhanced through processing, including atmospheric correction for aerosols, to improve the visual depiction of the land surface while maintaining realistic colors.',
              Subtitle: 'Terra / MODIS',
              Name: 'MODIS_Terra_Corrected_Reflectance_TrueColor',
              Identifier: 'MODIS_Terra_CorrectedReflectance_TrueColor',
              MetadataSpecification: {
                URL: 'https://cdn.earthdata.nasa.gov/umm/visualization/v1.1.0',
                Name: 'Visualization',
                Version: '1.1.0'
              }
            },
            visualizationType: 'tiles',
            collections: {
              count: 0
            }
          }]
        }
      })
    })

    test('visualizations', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .get('/search/visualizations.json?page_size=2')
        .reply(200, {
          items: [{
            concept_id: 'VIS100000-EDSC'
          }, {
            concept_id: 'VIS100001-EDSC'
          }]
        })

      const response = await server.executeOperation({
        variables: {},
        query: `{
          visualizations (params: { limit:2 }) {
            items {
              conceptId
            }
          }
        }`
      }, {
        contextValue
      })

      const { data, errors } = response.body.singleResult

      expect(errors).toBeUndefined()

      expect(data).toEqual({
        visualizations: {
          items: [{
            conceptId: 'VIS100000-EDSC'
          }, {
            conceptId: 'VIS100001-EDSC'
          }]
        }
      })
    })

    describe('visualization', () => {
      describe('with results', () => {
        test('returns results', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 7,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .get('/search/visualizations.json?concept_id=VIS100000-EDSC')
            .reply(200, {
              items: [{
                concept_id: 'VIS100000-EDSC'
              }]
            })

          const response = await server.executeOperation({
            variables: {},
            query: `{
              visualization (params: { conceptId: "VIS100000-EDSC" }) {
                conceptId
              }
            }`
          }, {
            contextValue
          })

          const { data, errors } = response.body.singleResult

          expect(errors).toBeUndefined()

          expect(data).toEqual({
            visualization: {
              conceptId: 'VIS100000-EDSC'
            }
          })
        })
      })

      describe('with no results', () => {
        test('returns no results', async () => {
          nock(/example-cmr/)
            .defaultReplyHeaders({
              'CMR-Took': 0,
              'CMR-Request-Id': 'abcd-1234-efgh-5678'
            })
            .get('/search/visualizations.json?concept_id=VIS100000-EDSC')
            .reply(200, {
              items: []
            })

          const response = await server.executeOperation({
            variables: {},
            query: `{
              visualization (params: { conceptId: "VIS100000-EDSC" }) {
                conceptId
              }
            }`
          }, {
            contextValue
          })

          const { data, errors } = response.body.singleResult

          expect(errors).toBeUndefined()

          expect(data).toEqual({
            visualization: null
          })
        })
      })
    })
  })

  describe('Mutation', () => {
    describe('restoreVisualizationRevision', () => {
      test('restores an old version of a visualization', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/visualizations.umm_json?concept_id=VIS100000-EDSC&all_revisions=true')
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'VIS100000-EDSC',
                'native-id': '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
                'revision-id': 1
              },
              umm: {
                EntryTitle: 'Tortor Elit Fusce Quam Risus'
              }
            }, {
              meta: {
                'concept-id': 'VIS100000-EDSC',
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
          .put('/ingest/providers/EDSC/visualizations/1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed')
          .reply(200, {
            'concept-id': 'VIS100000-EDSC',
            'revision-id': '3'
          })

        const response = await server.executeOperation({
          variables: {
            revisionId: '1',
            conceptId: 'VIS100000-EDSC'
          },
          query: `mutation RestoreVisualizationRevision (
              $conceptId: String!
              $revisionId: String!
            ) {
              restoreVisualizationRevision (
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
          restoreVisualizationRevision: {
            conceptId: 'VIS100000-EDSC',
            revisionId: '3'
          }
        })
      })
    })

    test('deleteVisualization', async () => {
      nock(/example-cmr/)
        .defaultReplyHeaders({
          'CMR-Took': 7,
          'CMR-Request-Id': 'abcd-1234-efgh-5678'
        })
        .delete(/ingest\/providers\/EDSC\/visualizations\/test-guid/)
        .reply(201, {
          'concept-id': 'VIS100000-EDSC',
          'revision-id': '2'
        })

      const response = await server.executeOperation({
        variables: {
          nativeId: 'test-guid',
          providerId: 'EDSC'
        },
        query: `mutation DeleteVisualization (
          $providerId: String!
          $nativeId: String!
        ) {
          deleteVisualization (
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
        deleteVisualization: {
          conceptId: 'VIS100000-EDSC',
          revisionId: '2'
        }
      })
    })
  })

  describe('Visualization', () => {
    describe('collections', () => {
      test('returns collections when querying a published record', async () => {
        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get(/visualizations\.json/)
          .reply(200, {
            items: [{
              concept_id: 'VIS100000-EDSC',
              association_details: {
                collections: [
                  {
                    data: {
                      association_type: 'visualization'
                    },
                    concept_id: 'C100000-EDSC'
                  }
                ]
              }
            }, {
              concept_id: 'VIS100001-EDSC',
              association_details: {
                collections: [
                  {
                    data: {
                      association_type: 'visualization'
                    },
                    concept_id: 'C100001-EDSC'
                  }
                ]
              }
            }]
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/collections.json?concept_id[]=C100000-EDSC&page_size=20')
          .reply(200, {
            feed: {
              entry: [{
                id: 'C100000-EDSC'
              }]
            }
          })

        nock(/example-cmr/)
          .defaultReplyHeaders({
            'CMR-Took': 7,
            'CMR-Request-Id': 'abcd-1234-efgh-5678'
          })
          .get('/search/collections.json?concept_id[]=C100001-EDSC&page_size=20')
          .reply(200, {
            feed: {
              entry: [{
                id: 'C100001-EDSC'
              }]
            }
          })

        const response = await server.executeOperation({
          variables: {},
          query: `{
            visualizations {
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

        const { data, errors } = response.body.singleResult

        expect(errors).toBeUndefined()

        expect(data).toEqual({
          visualizations: {
            items: [{
              conceptId: 'VIS100000-EDSC',
              collections: {
                items: [{
                  conceptId: 'C100000-EDSC'
                }]
              }
            }, {
              conceptId: 'VIS100001-EDSC',
              collections: {
                items: [{
                  conceptId: 'C100001-EDSC'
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
          .get(/visualization-drafts\.umm_json/)
          .reply(200, {
            items: [{
              meta: {
                'concept-id': 'VISD100000-EDSC'
              },
              umm: {}
            }, {
              meta: {
                'concept-id': 'VISD100001-EDSC'
              },
              umm: {}
            }]
          })

        const response = await server.executeOperation({
          variables: {
            params: {
              conceptType: 'Visualization'
            }
          },
          query: `query Drafts($params: DraftsInput) {
            drafts(params: $params) {
              items {
                previewMetadata {
                  ... on Visualization {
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

        const { data, errors } = response.body.singleResult

        expect(errors).toBeUndefined()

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
  })
})
