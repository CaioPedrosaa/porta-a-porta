import { getDatabase } from './connection';

// Schema inspection for the academic report (section 4 of the roteiro asks for
// evidence that the tables and the relationships exist). It is not a
// repository function: it reads the schema, not anybody's data, so it has no
// condominium to be scoped to and does not go through forTenant.
export async function checkDatabaseTables(): Promise<string[]> {
  const database = await getDatabase();

  const tables = await database.getAllAsync<{ name: string }>(
    `SELECT name
     FROM sqlite_master
     WHERE type = 'table'
       AND name NOT LIKE 'sqlite_%'
     ORDER BY name`
  );

  return tables.map((table) => table.name);
}

export async function checkDatabaseRelationships(): Promise<
  Record<string, { from: string; table: string; to: string }[]>
> {
  const database = await getDatabase();

  const tables = [
    'usuario',
    'produto',
    'pedido',
    'item_pedido',
    'avaliacao',
    'conversa',
    'mensagem_chat',
    'convite',
    'sessao',
  ];

  const relationships: Record<
    string,
    { from: string; table: string; to: string }[]
  > = {};

  for (const table of tables) {
    relationships[table] = await database.getAllAsync<{
      from: string;
      table: string;
      to: string;
    }>(`PRAGMA foreign_key_list("${table}")`);
  }

  return relationships;
}
