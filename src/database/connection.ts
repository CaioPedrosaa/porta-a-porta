import * as SQLite from 'expo-sqlite';

export type Database = SQLite.SQLiteDatabase;

let db: Database | null = null;

// The only place that opens the file. Repository functions do not call this:
// they go through forTenant(session) in tenant.ts, which is what keeps every
// query inside one condominium (CLAUDE.md rule 10).
export async function getDatabase(): Promise<Database> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('porta_a_porta.db');
  }

  return db;
}

// Tests open their own engine and need the module to forget the previous one.
export function resetDatabaseConnection(): void {
  db = null;
}
