const contentTables = new Map([['post','posts'], ['friendlink','friend_links']]);
const createAuditTable = `CREATE TABLE IF NOT EXISTS content_status_history (
  event_id INTEGER PRIMARY KEY,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
)`;

// Install triggers on the first admin save to this table. Keeping the DDL and
// save in one D1 transaction also covers concurrent first saves on old sites.
export async function runAuditedSave(db, type, statement) {
  const table = contentTables.get(type);
  if (!table) throw new Error('Unknown audited content type');
  const insert = 'INSERT INTO content_status_history (content_type,content_id,previous_status,new_status)';
  const results = await db.batch([
    db.prepare(createAuditTable),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS audit_${table}_insert AFTER INSERT ON ${table}
      BEGIN ${insert} VALUES ('${type}',NEW.id,NULL,NEW.status); END;`),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS audit_${table}_status AFTER UPDATE OF status ON ${table}
      WHEN OLD.status <> NEW.status
      BEGIN ${insert} VALUES ('${type}',NEW.id,OLD.status,NEW.status); END;`),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS audit_${table}_delete AFTER DELETE ON ${table}
      BEGIN ${insert} VALUES ('${type}',OLD.id,OLD.status,NULL); END;`),
    statement
  ]);
  return results.at(-1);
}
