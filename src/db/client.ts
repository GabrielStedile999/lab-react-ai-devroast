import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

type DatabaseClient = ReturnType<typeof postgres>;
type DatabaseInstance = ReturnType<typeof drizzle<typeof schema>>;

declare global {
  var __devroastSqlClient__: DatabaseClient | undefined;
  var __devroastDb__: DatabaseInstance | undefined;
}

function createDatabaseClient() {
  if (!databaseUrl) {
    return null;
  }

  const client =
    globalThis.__devroastSqlClient__ ??
    postgres(databaseUrl, {
      prepare: false,
    });

  const database =
    globalThis.__devroastDb__ ??
    drizzle(client, {
      schema,
      casing: "snake_case",
    });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__devroastSqlClient__ = client;
    globalThis.__devroastDb__ = database;
  }

  return {
    client,
    database,
  };
}

const connection = createDatabaseClient();

export const db = connection?.database ?? null;
export const sqlClient = connection?.client ?? null;
export const isDatabaseConfigured = Boolean(connection);

export function invariantDb() {
  if (!db) {
    throw new Error("DATABASE_URL is not configured.");
  }

  return db;
}
