// The website exposes a single public conversation per listing. Pending rows
// are visible to permitted users, but they do not increase the public count.
export function commentCount(thread) {
  if (Number.isInteger(thread?.count) && thread.count >= 0) return thread.count;
  return thread?.rows.filter(row => !row.pending).length || 0;
}

export function mayDelete(thread, row) {
  return !!(row && (row.mine || thread.mod || thread.owner));
}

export function commentAction(listingId, thread, draft, removeId = null) {
  if (!thread || !Number.isSafeInteger(+listingId) || +listingId <= 0) return null;
  if (removeId !== null) {
    const row = thread.rows.find(item => item.id === removeId);
    if (!Number.isSafeInteger(+removeId) || +removeId <= 0 || !mayDelete(thread, row)) return null;
    return { path: '/me/comments/' + removeId, body: { do: 'delete' } };
  }
  const body = draft.trim();
  if (body.length < 2 || body.length > 1000) return null;
  return { path: '/me/comments', body: { listing_id: +listingId, body } };
}

// Use the confirmed result immediately. The next poll reconciles moderation
// changes from the website without touching the text being composed.
export function applyComment(thread, result, removeId = null) {
  const id = removeId ?? result.row.id;
  const rows = thread.rows.filter(row => row.id !== id);
  if (removeId === null) rows.push(result.row);
  return { ...thread, rows, count: commentCount({ rows, count: result.count }) };
}
