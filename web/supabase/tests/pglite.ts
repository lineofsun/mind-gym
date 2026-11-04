import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";

/** Supabase 관리 스키마만 스텁으로 만들며 RLS·SQL 함수 자체는 실제 PostgreSQL로 실행한다. */
export async function createTestDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'',true),'''')::uuid';
    grant usage on schema public,auth to anon,authenticated,service_role;
    grant execute on function auth.uid() to anon,authenticated,service_role;
  `);
  const migrationDirectory = new URL("../migrations/", import.meta.url);
  for (const migration of (await readdir(migrationDirectory)).filter((file) => file.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(migration, migrationDirectory), "utf8"));
  }
  await db.exec(await readFile(new URL("../seed.sql", import.meta.url), "utf8"));
  return db;
}
