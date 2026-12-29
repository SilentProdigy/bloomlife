import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
test("profile isolation, circle invites and restricted roster in Postgres", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002";
  await pg.exec(`create role service_role;create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid stable language sql as $$select current_setting('app.subject')::uuid$$;
 grant usage on schema auth to authenticated,anon;`);
  await pg.exec(readFileSync("supabase/setup.sql", "utf8"));
  async function as(id) {
    await pg.exec(`set role authenticated;set app.subject='${id}'`);
  }
  async function circle(action, invite = null) {
    const { rows } = await pg.query(
      "select public.bloom_circle($1,$2,'Test','2027-01-04',6) as result",
      [action, invite],
    );
    return rows[0].result;
  }
  await as(a);
  await pg.exec(
    `insert into bloom_profiles(data) values ('{"note":"private"}')`,
  );
  const { code } = await circle("create");
  await as(b);
  assert.equal((await pg.query("select * from bloom_profiles")).rows.length, 0);
  assert.equal(
    (await pg.query("update bloom_profiles set data='{}' returning *")).rows
      .length,
    0,
  );
  await assert.rejects(
    pg.exec(`insert into bloom_profiles(user_id,data) values('${a}','{}')`),
  );
  await assert.rejects(circle("join", a));
  const joined = await circle("join", code);
  assert.equal(joined.members.length, 2);
  assert.deepEqual(Object.keys(joined.members[0]).sort(), [
    "nickname",
    "quests",
    "week",
  ]);
  assert.equal(
    (await pg.query("select * from bloom_private.members")).rows.length,
    1,
  );
  await circle("leave");
  await as(a);
  assert.equal((await circle("sync")).members.length, 1);
  await pg.exec("set role anon");
  await assert.rejects(circle("sync"));
  await assert.rejects(pg.query("select * from bloom_profiles"));
});
test("push subscriptions stay private", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(`create role service_role;create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
 create function auth.uid() returns uuid stable language sql as $$select current_setting('app.subject')::uuid$$;
 grant usage on schema auth to authenticated,anon;`);
  await pg.exec(readFileSync("supabase/setup.sql", "utf8"));
  await pg.exec(
    `set role authenticated;set app.subject='00000000-0000-4000-8000-000000000001';insert into bloom_push(subscription) values ('{"endpoint":"https://example.invalid"}');set app.subject='00000000-0000-4000-8000-000000000002';`,
  );
  assert.equal((await pg.query("select * from bloom_push")).rows.length, 0);
  assert.equal(
    (await pg.query("delete from bloom_push returning *")).rows.length,
    0,
  );
});
