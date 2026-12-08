// Creates or updates the database tables (safe to run any number of times).
// Usage: pnpm db:migrate   (reads DATABASE_URL from the environment or .env.local)
import { neon } from '@neondatabase/serverless';
import { SCHEMA } from '../src/lib/db/schema.ts';

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error('DATABASE_URL is not set (add it to .env.local or the environment).');
  process.exit(1);
}

const sql = neon(url);
for (const statement of SCHEMA) await sql.query(statement);

const tables = await sql`
  select table_name from information_schema.tables
  where table_schema = 'public' order by table_name
`;
const host = new URL(url).hostname.split('.')[0]; // endpoint id only, never credentials
console.log(`Schema up to date on ${host}: ${tables.map((t) => t.table_name).join(', ')}`);
