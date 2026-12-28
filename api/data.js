import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const pin = process.env.APP_PIN;
  if (!pin || req.headers['x-pin'] !== encodeURIComponent(pin)) {
    await new Promise(r => setTimeout(r, 1000));
    return res.status(401).end();
  }
  if (req.method !== 'POST' || !Array.isArray(req.body)) return res.status(400).end();
  const sql = neon(process.env.DATABASE_URL);
  await sql`create table if not exists hisab (id bigint primary key, item jsonb not null)`;
  await sql`
    insert into hisab (id, item)
    select (x->>'id')::bigint, x
    from jsonb_array_elements(${JSON.stringify(req.body)}::jsonb) x
    on conflict (id) do update set item = excluded.item
    where coalesce((excluded.item->>'del')::boolean, false)`;
  const rows = await sql`select item from hisab`;
  res.setHeader('Cache-Control', 'no-store');
  res.json(rows.map(r => r.item));
}
