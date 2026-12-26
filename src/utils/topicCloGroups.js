// Helpers for the Topic -> CLO mapping matrices (teacher tab, HOD review).

/**
 * Splits the matrix rows into one group per main topic: the topic itself followed by its sub-topics
 * (and their sub-topics). The API already sends rows in this order, so a new group starts at every
 * level-0 row. Each group is shown as its own small matrix.
 *
 *   [{ topic: {force row}, rows: [force, -> applying force, -> types of force] }, ...]
 */
export function groupTopicRows(rows = []) {
  const groups = [];
  rows.forEach((raw) => {
    const row = normalizeTopicRow(raw);
    if (row.level === 0 || groups.length === 0) {
      groups.push({ topic: row, rows: [row] });
    } else {
      groups[groups.length - 1].rows.push(row);
    }
  });
  return groups;
}

/** Reads one matrix row with camelCase or PascalCase names. */
export function normalizeTopicRow(r = {}) {
  const level = Number(r.level ?? r.Level ?? 0) || 0;
  const title = r.topicTitle ?? r.TopicTitle ?? "";
  return {
    topicId: r.topicId ?? r.TopicId,
    parentTopicId: r.parentTopicId ?? r.ParentTopicId ?? null,
    level,
    weekNo: r.weekNo ?? r.WeekNo ?? null,
    topicTitle: title,
    displayTitle: r.displayTitle ?? r.DisplayTitle ?? (level ? `${"-".repeat(level)}> ${title}` : title),
    mappedCloIds: (r.mappedCloIds ?? r.MappedCloIds ?? []).map(Number),
  };
}

/** Reads one CLO column with camelCase or PascalCase names. */
export function normalizeCloColumn(c = {}) {
  return {
    cloId: Number(c.cloId ?? c.CloId),
    cloCode: c.cloCode ?? c.CloCode ?? "",
    description: c.description ?? c.Description ?? "",
  };
}
