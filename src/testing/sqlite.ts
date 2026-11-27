import { DatabaseSync } from 'node:sqlite';

import type { Database } from '../database/connection';

// A real SQLite engine for the tests, not a mock that records SQL strings.
// node:sqlite ships with Node, so this costs no dependency, and it is the only
// way the isolation test (plano-p1.md item 4.4) can prove anything: a mock
// would happily "pass" a query whose WHERE clause forgot the condominium.
//
// It speaks the slice of the expo-sqlite API the repository uses.
export function openTestDatabase(): Database & { close: () => void } {
  const db = new DatabaseSync(':memory:');

  const plain = <T>(row: unknown): T => ({ ...(row as object) }) as T;

  const database = {
    async execAsync(sql: string) {
      db.exec(sql);
    },

    async runAsync(sql: string, ...params: unknown[]) {
      const result = db.prepare(sql).run(...(params as never[]));

      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },

    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      return db
        .prepare(sql)
        .all(...(params as never[]))
        .map((row) => plain<T>(row));
    },

    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      const row = db.prepare(sql).get(...(params as never[]));

      return row === undefined ? null : plain<T>(row);
    },

    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');

      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },

    close() {
      db.close();
    },
  };

  return database as unknown as Database & { close: () => void };
}
