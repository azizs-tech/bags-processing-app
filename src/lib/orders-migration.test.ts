import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";

const migration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261226000100_create_orders.sql"),
  "utf8",
);
const serviceMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261228000100_add_service_costs_and_pickup_status.sql"),
  "utf8",
);
const ownerA = "11111111-1111-4111-8111-111111111111";
const ownerB = "22222222-2222-4222-8222-222222222222";

describe("orders database migration", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = new PGlite();
    await db.exec(`
      create schema auth;
      create table auth.users (id uuid primary key);
      insert into auth.users (id) values ('${ownerA}'), ('${ownerB}');
      create function auth.uid() returns uuid
        language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create role authenticated;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
    `);
    await db.exec(migration);
    await db.exec(serviceMigration);
  });

  afterEach(async () => {
    await db.close();
  });

  it("creates an order table with exact integer kopecks and quantity constraints", async () => {
    const result = await db.query<{ column_name: string; data_type: string }>(
      `select column_name, data_type
       from information_schema.columns
       where table_schema = 'public' and table_name = 'orders'`,
    );
    const columns = new Map(result.rows.map((row) => [row.column_name, row.data_type]));

    expect(columns.get("purchase_price_kopecks")).toBe("bigint");
    expect(columns.get("selling_price_kopecks")).toBe("bigint");
    expect(columns.get("owner_id")).toBe("uuid");

    await expect(db.query(
      `insert into public.orders
       (owner_id, platform, delivery_company, bag_model, order_date, quantity,
        purchase_price_kopecks, selling_price_kopecks)
       values ($1, 'Market', 'Delivery', 'Classic', '2026-12-26', 0, 100, 150)`,
      [ownerA],
    )).rejects.toThrow();
  });

  it("adds the pickup point order status and a private service costs table", async () => {
    await db.query(
      `insert into public.orders
       (owner_id, platform, delivery_company, bag_model, order_date, quantity,
        purchase_price_kopecks, selling_price_kopecks, status)
       values ($1, 'Market', 'Courier', 'Classic', '2026-12-26', 1, 100, 150, 'at_pickup_point')`,
      [ownerA],
    );
    const table = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_name = 'service_costs'`,
    );
    expect(table.rows).toEqual([{ table_name: "service_costs" }]);
    const policies = await db.query<{ policyname: string }>(
      `select policyname from pg_policies where schemaname = 'public' and tablename = 'service_costs'`,
    );
    expect(policies.rows).toHaveLength(4);
  });

  it("isolates rows by authenticated owner", async () => {
    await db.exec(`
      insert into public.orders
        (owner_id, platform, delivery_company, bag_model, order_date, quantity,
         purchase_price_kopecks, selling_price_kopecks)
      values
        ('${ownerA}', 'Market A', 'Courier', 'Bag A', '2026-12-26', 1, 10000, 15000),
        ('${ownerB}', 'Market B', 'Courier', 'Bag B', '2026-12-26', 1, 20000, 25000);
      set request.jwt.claim.sub = '${ownerA}';
      set role authenticated;
    `);

    const visible = await db.query<{ platform: string }>(
      "select platform from public.orders order by platform",
    );
    expect(visible.rows).toEqual([{ platform: "Market A" }]);

    await expect(db.query(
      `insert into public.orders
       (owner_id, platform, delivery_company, bag_model, order_date, quantity,
        purchase_price_kopecks, selling_price_kopecks)
       values ('${ownerB}', 'Foreign', 'Courier', 'Bag X', '2026-12-26', 1, 100, 150)`,
    )).rejects.toThrow();
  });

  it("rejects a fully-returned status when some units remain", async () => {
    await expect(db.query(
      `insert into public.orders
       (owner_id, platform, delivery_company, bag_model, order_date, quantity,
        returned_quantity, purchase_price_kopecks, selling_price_kopecks, status)
       values ($1, 'Market', 'Courier', 'Classic', '2026-12-26', 3, 1, 100, 150, 'returned')`,
      [ownerA],
    )).rejects.toThrow();
  });
});
