// D1 can report SQLite errors on the exception itself or on its cause.
export function isMissingTable(error, table) {
  return [error, error?.cause].some(detail => {
    const match = /\bno such table: (?:main\.)?(\w+)(?=[:\s]|$)/i.exec(detail?.message);
    return match?.[1] === table;
  });
}
