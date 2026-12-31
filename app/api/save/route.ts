import { Pool } from "pg";
import { NextResponse } from "next/server";

// Cloud save for World Life, stored in the Neon database linked to the Vercel project.
// Neon's integration exposes WORLD_LIFE_DATABASE_URL; the Node runtime is required for `pg`.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 64 * 1024;
const CHARACTERS = ["amara", "malik", "noah"];

let pool: Pool | null = null;
let tableReady: Promise<void> | null = null;

function getPool() {
  const connectionString = process.env.WORLD_LIFE_DATABASE_URL;
  if (!connectionString) throw new Error("WORLD_LIFE_DATABASE_URL is not set");
  if (!pool) pool = new Pool({ connectionString, max: 3 });
  return pool;
}

function ensureTable() {
  if (!tableReady) {
    tableReady = getPool()
      .query(`
        CREATE TABLE IF NOT EXISTS world_life_saves (
          sync_id    uuid PRIMARY KEY,
          data       jsonb NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `)
      .then(() => undefined)
      .catch((error) => {
        tableReady = null; // retry on the next request
        throw error;
      });
  }
  return tableReady;
}

function isValidState(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const state = value as { version?: unknown; characterId?: unknown; credits?: unknown };
  return state.version === 1
    && typeof state.characterId === "string"
    && CHARACTERS.includes(state.characterId)
    && typeof state.credits === "number";
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// GET /api/save?id=<sync id>  -> { state } or 404
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return jsonError("Invalid sync id", 400);

  try {
    await ensureTable();
    const result = await getPool().query("SELECT data, updated_at FROM world_life_saves WHERE sync_id = $1", [id]);
    if (result.rowCount === 0) return jsonError("No save for this sync id", 404);
    return NextResponse.json({ state: result.rows[0].data, updatedAt: result.rows[0].updated_at });
  } catch (error) {
    console.error("[save:GET]", error);
    return jsonError("Cloud save unavailable", 503);
  }
}

// PUT /api/save  body: { id, state }  -> { ok: true, updatedAt }
export async function PUT(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return jsonError("Save too large", 413);

  let body: { id?: unknown; state?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  if (typeof body.id !== "string" || !UUID.test(body.id)) return jsonError("Invalid sync id", 400);
  if (!isValidState(body.state)) return jsonError("Invalid save", 400);

  try {
    await ensureTable();
    const result = await getPool().query(
      `INSERT INTO world_life_saves (sync_id, data, updated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (sync_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
       RETURNING updated_at`,
      [body.id, JSON.stringify(body.state)],
    );
    return NextResponse.json({ ok: true, updatedAt: result.rows[0].updated_at });
  } catch (error) {
    console.error("[save:PUT]", error);
    return jsonError("Cloud save unavailable", 503);
  }
}
