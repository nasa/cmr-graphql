import { parseResolveInfo } from 'graphql-parse-resolve-info'
import { rule } from '../shield'

import { hasPermission } from '../../utils/hasPermission'
import { forbiddenError } from '../../utils/forbiddenError'
import { parseRequestedFields } from '../../utils/parseRequestedFields'

const ERROR = 'Not authorized to perform [update] on object [GROUP]'

/**
 * Require the `create` permission on GROUP for a given tag: the system GROUP
 * object when the tag is CMR, otherwise the provider named by the tag.
 * @method
 * @return {Promise<boolean>}
 */
const canModifyGroupsForTag = async (context, tag) => {
  const { edlUsername } = context

  if (tag === 'CMR') {
    return hasPermission(
      context,
      {
        permissions: 'create',
        permissionOptions: {
          user_id: edlUsername,
          system_object: 'GROUP'
        }
      }
    )
  }

  return hasPermission(
    context,
    {
      permissions: 'create',
      permissionOptions: {
        provider: tag,
        target: 'GROUP',
        user_id: edlUsername
      }
    }
  )
}

/**
 * Check to see if the user can update the requested group. Unlike createGroup, the
 * authorization for updateGroup must be based on the group being changed rather than
 * on the `tag` argument (which is the group's new tag). Fetches the group from EDL to
 * determine its current tag (provider), then requires the `create` permission on GROUP
 * for that provider, or the system GROUP object when the current tag is CMR, mirroring
 * how canReadGroup authorizes the read path. When the update also moves the group to a
 * new tag, the same permission is required on the new tag.
 * @method
 * @return {(true|ForbiddenError)}
 */
export const canUpdateGroup = rule()(async (parent, params, context, info) => {
  const { dataSources, edlUsername } = context

  if (!edlUsername) {
    return forbiddenError(ERROR)
  }

  // Fetch the group being updated so that permissions are checked against its current
  // tag (provider), not the tag supplied in the mutation arguments.
  const resolvedInfo = parseResolveInfo(info)
  const requestInfo = parseRequestedFields(resolvedInfo, {}, 'group')
  const group = await dataSources.groupSourceFetch(
    params,
    context,
    requestInfo
  )

  const { tag: currentTag } = group

  // Must be allowed to modify groups for the group's current provider/system.
  if (!(await canModifyGroupsForTag(context, currentTag))) {
    return forbiddenError(ERROR)
  }

  // When the update changes the tag, require the same right on the new tag too.
  const { tag: newTag } = params
  if (newTag && newTag !== currentTag) {
    if (!(await canModifyGroupsForTag(context, newTag))) {
      return forbiddenError(ERROR)
    }
  }

  return true
})
