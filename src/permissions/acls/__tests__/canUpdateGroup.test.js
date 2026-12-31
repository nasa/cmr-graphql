import { canUpdateGroup } from '../canUpdateGroup'

import * as hasPermission from '../../../utils/hasPermission'
import { forbiddenError } from '../../../utils/forbiddenError'

vi.mock('graphql-parse-resolve-info')
vi.mock('../../../utils/parseRequestedFields')

const ERROR = 'Not authorized to perform [update] on object [GROUP]'

describe('canUpdateGroup', () => {
  describe('when the group is a CMR (system) group', () => {
    test('returns true if the user has the system GROUP create permission', async () => {
      const hasPermissionMock = vi.spyOn(hasPermission, 'hasPermission').mockResolvedValue(true)

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'CMR' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(true)
      expect(hasPermissionMock).toHaveBeenCalledWith(
        expect.any(Object),
        {
          permissions: 'create',
          permissionOptions: {
            user_id: 'test-user',
            system_object: 'GROUP'
          }
        }
      )
    })

    test('throws a ForbiddenError if the user lacks the system permission', async () => {
      vi.spyOn(hasPermission, 'hasPermission').mockResolvedValue(false)

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'CMR' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(forbiddenError(ERROR))
    })
  })

  describe('when the group is a provider group', () => {
    test('returns true if the user has create on the group current provider', async () => {
      const hasPermissionMock = vi.spyOn(hasPermission, 'hasPermission').mockResolvedValue(true)

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'PROV_A' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(true)
      expect(hasPermissionMock).toHaveBeenCalledWith(
        expect.any(Object),
        {
          permissions: 'create',
          permissionOptions: {
            provider: 'PROV_A',
            target: 'GROUP',
            user_id: 'test-user'
          }
        }
      )
    })

    test('throws a ForbiddenError when the user only manages a different provider', async () => {
      // The user can create groups on PROV_A, but the group being updated belongs to PROV_B.
      vi.spyOn(hasPermission, 'hasPermission').mockImplementation(
        (context, { permissionOptions }) => Promise.resolve(permissionOptions.provider === 'PROV_A')
      )

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'PROV_B' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(forbiddenError(ERROR))
    })

    test('throws a ForbiddenError when a PROV_A manager targets a CMR system group', async () => {
      // The reported case: a provider manager must not update a system group.
      vi.spyOn(hasPermission, 'hasPermission').mockImplementation(
        (context, { permissionOptions }) => Promise.resolve(permissionOptions.provider === 'PROV_A')
      )

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678', tag: 'PROV_A' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'CMR' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(forbiddenError(ERROR))
    })
  })

  describe('when the update changes the tag', () => {
    test('requires the permission on both the current and the new tag', async () => {
      // Manager of PROV_A moving a PROV_A group to PROV_B, without rights on PROV_B.
      vi.spyOn(hasPermission, 'hasPermission').mockImplementation(
        (context, { permissionOptions }) => Promise.resolve(permissionOptions.provider === 'PROV_A')
      )

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678', tag: 'PROV_B' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'PROV_A' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(forbiddenError(ERROR))
    })

    test('returns true when the user has the permission on both tags', async () => {
      vi.spyOn(hasPermission, 'hasPermission').mockImplementation(
        (context, { permissionOptions }) => Promise.resolve(['PROV_A', 'PROV_B'].includes(permissionOptions.provider))
      )

      const result = await canUpdateGroup.resolve(
        null,
        { id: '1234-abcd-5678', tag: 'PROV_B' },
        {
          dataSources: {
            groupSourceFetch: vi.fn().mockResolvedValue({ tag: 'PROV_A' })
          },
          edlUsername: 'test-user'
        },
        {}
      )

      expect(result).toEqual(true)
    })
  })

  test('throws a ForbiddenError if the user does not exist', async () => {
    const result = await canUpdateGroup.resolve(
      null,
      { id: '1234-abcd-5678' },
      { edlUsername: null },
      {}
    )

    expect(result).toEqual(forbiddenError(ERROR))
  })
})
