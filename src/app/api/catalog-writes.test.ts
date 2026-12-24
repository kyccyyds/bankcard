import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { auth } from "@/lib/auth";
import { PrismaClient } from "@/generated/prisma/client";
import { versionHeaders } from "@/lib/record-version";
import * as banks from "./banks/[id]/route";
import * as cards from "./cards/[id]/route";
import { PATCH as reorderCards } from "./cards/reorder/route";
import { PATCH as reorderBanks } from "./banks/reorder/route";
import { POST as createBank } from "./banks/route";
import { POST as createCard } from "./cards/route";

let client: PrismaClient;
vi.mock("@/lib/prisma", () => ({ get prisma() { return client; } }));
vi.mock("@/lib/auth", () => ({ auth: { verify: (token: string) => token === "fixture" } }));

const directory = mkdtempSync(join(tmpdir(), "bankcard-catalog-"));
const dbPath = join(directory, "catalog.db");

beforeAll(async () => {
  const db = new Database(dbPath);
  try {
    const migrations = join(process.cwd(), "prisma", "migrations");
    for (const entry of readdirSync(migrations, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) db.exec(readFileSync(join(migrations, entry.name, "migration.sql"), "utf8"));
    }
  } finally {
    db.close();
  }
  const adapter = new PrismaBetterSqlite3({ url: "file:" + dbPath });
  client = new PrismaClient({ adapter });
});

afterEach(() => { vi.restoreAllMocks(); });

beforeEach(async () => {
  await client.card.deleteMany();
  await client.bank.deleteMany();
  for (const [order, bankId] of ["alpha", "beta", "empty"].entries()) {
    await client.bank.create({ data: { bankId, name: bankId, shortName: bankId, localName: bankId, order } });
  }
  for (const [order, bankId] of ["alpha", "alpha", "beta"].entries()) {
    await client.card.create({ data: {
      bankId, name: "Card " + order, network: "visa", type: "debit", date: "2026-01", imageUrl: "/img/test.png", order,
    } });
  }
});

afterAll(async () => {
  await client?.$disconnect();
  rmSync(directory, { recursive: true, force: true });
});

function request(method: string, body?: object, version?: Date) {
  return new NextRequest("http://localhost/api/test", {
    method,
    headers: {
      "Content-Type": "application/json", cookie: "session_token=fixture",
      ...versionHeaders(version ? { updatedAt: version.toISOString() } : null),
    },
    body: JSON.stringify(body),
  });
}

const params = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });

it("preserves layout on partial edits and defaults old clients to landscape", async () => {
  const body = { name: "Test", date: "2026-12", bankId: "alpha", network: "visa", imageUrl: "/img/card/demo.webp" };
  const original = await client.card.findFirstOrThrow();
  expect(original.cardLayout).toBe("landscape");
  const created = await createCard(request("POST", body));
  expect(await created.json()).toMatchObject({ cardLayout: "landscape" });
  const rotated = await createCard(request("POST", { ...body, cardLayout: "portrait90" }));
  const card = await rotated.json();
  expect(card.cardLayout).toBe("portrait90");
  for (const [edit, expected] of [
    [{ name: "Updated" }, "portrait90"],
    [{ cardLayout: "portrait" }, "portrait"],
    [{ cardLayout: "landscape" }, "landscape"],
  ] as const) {
    const saved = await cards.PUT(request("PUT", edit), params(card.id));
    expect(await saved.json()).toMatchObject({ cardLayout: expected, imageUrl: body.imageUrl });
  }
});

it("allows only one of two concurrent creates with the same bank ID", async () => {
  const create = () => createBank(request("POST", { bankId: "new", shortName: "N", name: "New" }));
  const responses = await Promise.all([create(), create()]);
  expect(responses.map(r => r.status).sort()).toEqual([201, 400]);
  expect(await client.bank.count({ where: { bankId: "new" } })).toBe(1);
});

it("advances the version even if the clock is behind the last edit", async () => {
  const version = new Date("2099-01-01T00:00:00Z");
  const bank = await client.bank.update({ where: { bankId: "empty" }, data: { updatedAt: version } });
  const saved = await banks.PUT(request("PUT", { name: "Edited" }, version), params(bank.id));
  expect(saved.status).toBe(200);
  expect(Date.parse((await saved.json()).updatedAt)).toBeGreaterThan(version.getTime());
});

it("does not delete a record if the requesting session was revoked while waiting", async () => {
  const bank = await client.bank.findUniqueOrThrow({ where: { bankId: "empty" } });
  vi.spyOn(auth, "verify").mockReturnValueOnce(true).mockReturnValue(false);
  const response = await banks.DELETE(request("DELETE", undefined, bank.updatedAt), params(bank.id));
  expect(response.status).toBe(401);
  expect(await client.bank.count({ where: { id: bank.id } })).toBe(1);
});

it("rolls back all rows if a session is revoked before reorder commit", async () => {
  const load = () => client.bank.findMany({ orderBy: { order: "asc" }, select: { id: true, order: true, updatedAt: true } });
  const before = await load();
  const previousIds = before.map(row => row.id);
  const orderedIds = [...previousIds].reverse();
  // Accept request, parsed body, and transaction entry. Reject the final check.
  vi.spyOn(auth, "verify").mockReturnValueOnce(true).mockReturnValueOnce(true)
    .mockReturnValueOnce(true).mockReturnValue(false);
  const response = await reorderBanks(request("PATCH", { orderedIds, previousIds }));
  expect(response.status).toBe(401);
  expect(await load()).toEqual(before);
});

it("serializes two simultaneous edits with the same card version", async () => {
  const card = await client.card.findFirstOrThrow();
  const edit = (name: string) => cards.PUT(request("PUT", { name }, card.updatedAt), params(card.id));
  const replies = await Promise.all([edit("first"), edit("second")]);
  expect(replies.map(r => r.status).sort()).toEqual([200, 409]);
  const result = await client.card.findUniqueOrThrow({ where: { id: card.id } });
  expect(result.name).toBe((await replies.find(r => r.ok)!.json()).name);
});

it("protects edits and deletes against stale card and bank versions", async () => {
  const bank = await client.bank.findUniqueOrThrow({ where: { bankId: "empty" } });
  const card = await client.card.findFirstOrThrow({ where: { bankId: "beta" } });
  for (const [route, record] of [[banks, bank], [cards, card]] as const) {
    const context = params(record.id);
    const update = (name: string) => route.PUT(request("PUT", { name }, record.updatedAt), context);
    expect((await update("saved")).status).toBe(200);
    expect((await update("outdated")).status).toBe(409);
    expect((await route.DELETE(request("DELETE", undefined, record.updatedAt), context)).status).toBe(409);
    const saved = await (await route.GET(new NextRequest("http://localhost"), context)).json();
    expect(saved.name).toBe("saved");
    expect((await route.DELETE(request("DELETE", undefined, new Date(saved.updatedAt)), context)).status).toBe(200);
  }
});

it("requires a bank for card sorting and refuses a stale order even when IDs are unchanged", async () => {
  const orderBy = { order: "asc" } as const;
  const load = async () => (await client.card.findMany({ where: { bankId: "alpha" }, orderBy })).map(row => row.id);
  const previousIds = await load();
  const orderedIds = [...previousIds].reverse();
  const patch = (body: object) => reorderCards(request("PATCH", body));
  expect((await patch({ orderedIds })).status).toBe(400);
  expect((await patch({ bankId: "alpha", orderedIds: [orderedIds[0]] })).status).toBe(409);
  expect((await patch({ bankId: "alpha", orderedIds, previousIds })).status).toBe(200);
  expect((await patch({ bankId: "alpha", orderedIds: previousIds, previousIds })).status).toBe(409);
  expect(await load()).toEqual(orderedIds);
});

it("refuses a stale bank reorder and prevents removing a non-empty bank", async () => {
  const rows = await client.bank.findMany({ orderBy: { order: "asc" } });
  const previousIds = rows.map(row => row.id);
  const orderedIds = [...previousIds].reverse();
  const patch = (ids: number[]) => reorderBanks(request("PATCH", { orderedIds: ids, previousIds }));
  expect((await patch(orderedIds)).status).toBe(200);
  expect((await patch(previousIds)).status).toBe(409);
  const bank = await client.bank.findUniqueOrThrow({ where: { bankId: "alpha" } });
  expect((await banks.DELETE(request("DELETE", undefined, bank.updatedAt), params(bank.id))).status).toBe(400);
});
