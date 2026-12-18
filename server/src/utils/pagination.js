/** Reads ?page & ?limit safely. */
export function paginate(query, defaultLimit = 24, maxLimit = 60) {
  const page = Math.min(1000, Math.max(1, parseInt(query.page, 10) || 1));
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const pageMeta = (total, page, limit) => ({ total, page, pages: Math.max(1, Math.ceil(total / limit)) });

/** Turns aggregate [{ _id, count }] into { [_id]: count }. */
export const countsToMap = (groups) => Object.fromEntries(groups.map((g) => [g._id, g.count]));
