import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const OWNER = "00000000-0000-0000-0000-000000000001";
const ESTIMATOR = "00000000-0000-0000-0000-000000000002";
const MEASURER = "00000000-0000-0000-0000-000000000003";

let db: PGlite;

/** Runs one query as a signed-in person, or as a visitor without an account. */
async function as<T>(user: string | null, sql: string): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated; set local app.person = '${user ?? ""}'`);
    return (await tx.query<T>(sql)).rows;
  });
}
const rows = async <T>(sql: string) => (await db.query<T>(sql)).rows;

/** A quote on the payment page with a held visit. Returns its key. */
async function addQuote(date: string, heldUntil = "now() + interval '30 minutes'"): Promise<string> {
  const [{ id, key }] = await rows<{ id: number; key: string }>(
    `insert into quotes (customer_name, email, area, kitchen) values ('June Abbott', 'june@mail.example', 'Mill Street', '{}') returning id, key`,
  );
  await db.exec(`
    insert into quote_prices (quote_id, book_version, low, high, lines) values (${id}, 'v1', 100, 200, '[]');
    insert into deposits (quote_id, status) values (${id}, 'waiting');
    insert into visits values (${id}, '${date}', '09:00', ${heldUntil});
  `);
  return key;
}
const settle = async (event: string, key: string, session = `cs_${key}`, amount = 25000) =>
  (await rows<{ result: string }>(`select settle_deposit('${event}', '${key}', '${session}', 'pi_${session}', ${amount}) as result`))[0].result;

beforeAll(async () => {
  db = new PGlite();
  // Supabase brings these; plain Postgres does not.
  await db.exec(`
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.person', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
  `);
  await db.exec(readFileSync("supabase/migrations/0001_shop.sql", "utf8"));
  await db.exec(`
    grant select, insert, update, delete on all tables in schema public to authenticated;
    insert into staff values ('${OWNER}', 'Nora', 'owner'), ('${ESTIMATOR}', 'Owen', 'estimator'), ('${MEASURER}', 'Dana', 'measurer');
    insert into price_books values ('v1', '2027-01-04', 'First', '{}');
    insert into cost_shares values ('base', 0.58);
    insert into earlier_months values ('2025-01-01', 186240, 97310, 104650);
  `);
});
beforeEach(async () => {
  await db.exec("truncate quotes, stripe_events cascade");
});

describe("row level security", () => {
  beforeEach(async () => {
    await addQuote("2027-01-12");
  });
  const count = async (user: string | null, table: string) => (await as(user, `select * from ${table}`)).length;

  it("shows a visitor nothing", async () => {
    for (const table of ["quotes", "visits", "quote_prices", "deposits", "price_books", "cost_shares", "earlier_months", "staff", "stripe_events"]) {
      expect(await count(null, table)).toBe(0);
    }
    await expect(as(null, "insert into quotes (customer_name, email, area, kitchen) values ('Eve', 'e@mail.example', 'x', '{}')")).rejects.toThrow("row-level security");
  });

  it("shows the measurer visits without money", async () => {
    expect(await count(MEASURER, "visits")).toBe(1);
    expect(await count(MEASURER, "quotes")).toBe(1);
    expect(await count(MEASURER, "quote_prices")).toBe(0);
    expect(await count(MEASURER, "deposits")).toBe(0);
    expect(await count(MEASURER, "price_books")).toBe(0);
    expect(await count(MEASURER, "earlier_months")).toBe(0);
  });

  it("lets the office read earlier months, and nobody change them", async () => {
    expect(await count(ESTIMATOR, "earlier_months")).toBe(1);
    await as(OWNER, "update earlier_months set quoted = 0");
    expect(await rows("select quoted from earlier_months")).toEqual([{ quoted: 186240 }]);
  });

  it("keeps costs and new prices for the owner", async () => {
    expect(await count(ESTIMATOR, "quote_prices")).toBe(1);
    expect(await count(ESTIMATOR, "cost_shares")).toBe(0);
    expect(await count(OWNER, "cost_shares")).toBe(1);
    const add = "insert into price_books values ('v2', '2027-02-01', 'Second', '{}')";
    await expect(as(ESTIMATOR, add)).rejects.toThrow("row-level security");
    await as(OWNER, add);
    // Nobody edits a published book, not even the owner.
    await as(OWNER, "update price_books set note = 'Changed' where version = 'v1'");
    expect(await rows("select note from price_books where version = 'v1'")).toEqual([{ note: "First" }]);
  });

  it("does not let staff settle a deposit by hand", async () => {
    await expect(as(OWNER, "select settle_deposit('e', gen_random_uuid(), 's', 'p', 25000)")).rejects.toThrow("permission denied");
  });
});

describe("settle_deposit", () => {
  it("books the visit once", async () => {
    const key = await addQuote("2027-01-12");
    expect(await settle("evt_1", key)).toBe("settled");
    expect(await settle("evt_1", key)).toBe("repeated");
    expect(await rows("select status, held_until from quotes join visits on quote_id = id")).toEqual([{ status: "deposit", held_until: null }]);
  });

  it("keeps the money but frees the visit when the time is gone", async () => {
    const [late, quick] = [await addQuote("2027-01-12", "now() - interval '1 minute'"), await addQuote("2027-01-12")];
    await settle("evt_1", quick);
    expect(await settle("evt_2", late)).toBe("settled");
    expect(await rows("select count(*)::int as visits from visits")).toEqual([{ visits: 1 }]);
    expect(await rows("select count(*)::int as paid from deposits where status = 'paid'")).toEqual([{ paid: 2 }]);
  });

  it("refuses another amount and remembers nothing about it", async () => {
    const key = await addQuote("2027-01-12");
    await expect(settle("evt_1", key, "cs_1", 1)).rejects.toThrow("$250");
    expect(await settle("evt_1", key, "cs_1")).toBe("settled");
  });

  it("notes a second payment", async () => {
    const key = await addQuote("2027-01-12");
    await settle("evt_1", key, "cs_1");
    await settle("evt_2", key, "cs_2");
    expect(await rows("select session_id, extra_session_id from deposits")).toEqual([{ session_id: "cs_1", extra_session_id: "cs_2" }]);
  });
});

describe("constraints", () => {
  it("refuse weekends, odd times and a measured quote without sizes", async () => {
    await expect(addQuote("2027-01-09")).rejects.toThrow("visit_date");
    await addQuote("2027-01-12");
    await expect(db.exec("update visits set visit_time = '10:00'")).rejects.toThrow("visit_time");
    await expect(db.exec("update quotes set status = 'measured'")).rejects.toThrow("check constraint");
  });
});
