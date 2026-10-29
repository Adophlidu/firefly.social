import { z } from 'zod/v3';

// One path segment: handles, fids, addresses, DIDs and percent-encoded handles; never `.` or `..`.
const PATH_SEGMENT = String.raw`[\w%:-]+(?:\.[\w%:-]+)*`;

// What RouteResolver.profile produces: `/profile/:uid`, `/profile/:source/:handle` and
// `/profile/:source/:handle/:category`. Nothing outside the profile pages can be revalidated.
export const ProfilePagePath = z
    .string()
    .max(256)
    .regex(new RegExp(String.raw`^/profile(?:/${PATH_SEGMENT}){1,3}$`));

export const RefreshPagesCacheInput = z.object({
    paths: z.array(ProfilePagePath).min(1).max(10),
    type: z.enum(['layout']),
});
