// Older API clients can omit preconditions. The admin UI always sends the
// version it displayed so another tab's edits cannot silently be overwritten.
export function versionHeaders(record: { updatedAt: string } | null): Record<string, string> {
  return record ? { "X-Record-Version": record.updatedAt } : {};
}

export function versionChanged(request: Request, current: { updatedAt: Date }) {
  const expected = request.headers.get("X-Record-Version");
  return expected !== null && expected !== current.updatedAt.toISOString();
}

// The clock may move backwards or multiple writes may share one millisecond.
export function nextVersion(current: { updatedAt: Date }) {
  return new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1));
}

export function canReorder(rows: { id: number }[], orderedIds: number[], previousIds?: number[]) {
  if (previousIds && (previousIds.length !== rows.length || rows.some((row, i) => row.id !== previousIds[i]))) {
    return false;
  }
  const requested = new Set(orderedIds);
  return rows.length === orderedIds.length && rows.every(row => requested.has(row.id));
}
