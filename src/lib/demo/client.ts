/**
 * A small in-memory stand-in for the Supabase client, used in demo mode.
 * Reads come from DEMO_TABLES (with simple foreign-key embedding); writes are
 * refused with a friendly message, so nothing is ever saved.
 */
import { DEMO_TABLES, DEMO_USER_ID } from "./data";
import { DEMO_COOKIE } from "./mode";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string; code?: string } | null; count?: number | null; status?: number };

const WRITE_ERROR = { message: "This is a demo store, so changes aren't saved.", code: "DEMO" };

const singular = (t: string) => (t.endsWith("ies") ? t.slice(0, -3) + "y" : t.endsWith("s") ? t.slice(0, -1) : t);
const fkKeys = (t: string) => {
  const s = singular(t);
  const last = s.split("_").pop()!;
  return last === s ? [`${s}_id`] : [`${s}_id`, `${last}_id`];
};

/** Splits a PostgREST select string at top-level commas. */
function splitTop(sel: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function embed(table: string, rows: Row[], select: string): Row[] {
  const parts = splitTop(select || "*");
  const rels = parts
    .map((p) => p.match(/^(?:([a-zA-Z_]+):)?([a-zA-Z_]+)(?:![a-zA-Z_]+)?\(([\s\S]*)\)$/))
    .filter(Boolean) as RegExpMatchArray[];
  if (!rels.length) return rows.map((r) => ({ ...r }));
  return rows.map((row) => {
    const out: Row = { ...row };
    for (const m of rels) {
      const alias = m[1] || m[2];
      const rel = m[2];
      const inner = m[3];
      const target = DEMO_TABLES[rel] ?? [];
      const key = fkKeys(rel).find((k) => k in row);
      if (key) {
        const hit = target.find((t) => t.id === row[key]);
        out[alias] = hit ? embed(rel, [hit], inner)[0] : null;
      } else {
        const back = fkKeys(table);
        const kids = target.filter((t) => back.some((k) => t[k] === row.id));
        out[alias] = embed(rel, kids, inner);
      }
    }
    return out;
  });
}

type Filter = (r: Row) => boolean;

class Query implements PromiseLike<Result> {
  private filters: Filter[] = [];
  private sorts: [string, boolean][] = [];
  private lim: number | null = null;
  private off = 0;
  private sel = "*";
  private mode: "many" | "single" | "maybe" = "many";
  private head = false;
  private countOn = false;
  private write = false;

  constructor(private table: string) {}

  select(sel = "*", opts?: { count?: string; head?: boolean }) {
    this.sel = sel;
    if (opts?.count) this.countOn = true;
    if (opts?.head) this.head = true;
    return this;
  }
  insert() { this.write = true; return this; }
  update() { this.write = true; return this; }
  upsert() { this.write = true; return this; }
  delete() { this.write = true; return this; }

  private add(col: string, f: (v: unknown) => boolean) {
    if (col.includes(".")) return this; // filters on embedded tables are ignored
    this.filters.push((r) => f(r[col]));
    return this;
  }
  eq(c: string, v: unknown) { return this.add(c, (x) => x === v || String(x) === String(v)); }
  neq(c: string, v: unknown) { return this.add(c, (x) => x !== v); }
  in(c: string, vs: unknown[]) { return this.add(c, (x) => (vs ?? []).some((v) => v === x || String(v) === String(x))); }
  is(c: string, v: unknown) { return this.add(c, (x) => (v === null ? x == null : x === v)); }
  gt(c: string, v: unknown) { return this.add(c, (x) => (x as number) > (v as number)); }
  gte(c: string, v: unknown) { return this.add(c, (x) => (x as number) >= (v as number)); }
  lt(c: string, v: unknown) { return this.add(c, (x) => (x as number) < (v as number)); }
  lte(c: string, v: unknown) { return this.add(c, (x) => (x as number) <= (v as number)); }
  ilike(c: string, p: string) {
    const re = new RegExp("^" + String(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
    return this.add(c, (x) => re.test(String(x ?? "")));
  }
  like(c: string, p: string) { return this.ilike(c, p); }
  match(o: Record<string, unknown>) { Object.entries(o).forEach(([k, v]) => this.eq(k, v)); return this; }
  // Accepted and ignored: or, not, filter, contains, containedBy, overlaps, textSearch.
  or() { return this; }
  not() { return this; }
  filter() { return this; }
  contains() { return this; }
  containedBy() { return this; }
  overlaps() { return this; }
  textSearch() { return this; }
  returns() { return this; }
  abortSignal() { return this; }
  throwOnError() { return this; }
  order(c: string, o?: { ascending?: boolean; foreignTable?: string; referencedTable?: string }) {
    if (!c.includes(".") && !o?.foreignTable && !o?.referencedTable) this.sorts.push([c, o?.ascending !== false]);
    return this;
  }
  limit(n: number) { this.lim = n; return this; }
  range(a: number, b: number) { this.off = a; this.lim = b - a + 1; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybe"; return this; }
  csv() { return this; }

  private run(): Result {
    if (this.write) return { data: null, error: WRITE_ERROR, status: 400 };
    let rows = (DEMO_TABLES[this.table] ?? []).filter((r) => this.filters.every((f) => f(r)));
    for (const [c, asc] of [...this.sorts].reverse()) {
      rows = [...rows].sort((a, b) => {
        const x = a[c] as never, y = b[c] as never;
        if (x === y) return 0;
        if (x == null) return 1;
        if (y == null) return -1;
        return (x > y ? 1 : -1) * (asc ? 1 : -1);
      });
    }
    const count = rows.length;
    rows = rows.slice(this.off, this.lim == null ? undefined : this.off + this.lim);
    if (this.head) return { data: null, error: null, count, status: 200 };
    const data = embed(this.table, rows, this.sel);
    if (this.mode === "single") {
      return data.length ? { data: data[0], error: null, status: 200 } : { data: null, error: { message: "Not found", code: "PGRST116" }, status: 406 };
    }
    if (this.mode === "maybe") return { data: data[0] ?? null, error: null, status: 200 };
    return { data, error: null, count: this.countOn ? count : null, status: 200 };
  }

  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve(this.run()).then(ok, bad);
  }
}

const demoUser = () => ({
  id: DEMO_USER_ID, email: "demo@miroon.example.com", aud: "authenticated", role: "authenticated",
  user_metadata: { full_name: "Demo Visitor" }, app_metadata: {}, created_at: "2026-11-01T09:00:00.000Z",
});

type CookieReader = () => boolean;

function rpc(name: string, args: Record<string, unknown> | undefined, signedIn: CookieReader): Promise<Result> {
  const ok = (data: unknown) => Promise.resolve({ data, error: null } as Result);
  switch (name) {
    case "is_admin":
    case "is_staff":
      return ok(signedIn());
    case "variant_stock": {
      const ids = (args?.p_variant_ids as string[]) ?? [];
      return ok(ids.map((id) => ({
        variant_id: id,
        on_hand: DEMO_TABLES.inventory_batches.filter((b) => b.variant_id === id).reduce((s, b) => s + Number(b.remaining_quantity), 0),
      })));
    }
    case "get_site_content":
    case "admin_list_staff":
    case "fin_cod_orders":
      return ok([]);
    default:
      if (/^(fin_save|fin_reverse|fin_record|fin_sync|payment_|admin_|update_|confirm_|release_)/.test(name)) {
        return Promise.resolve({ data: null, error: WRITE_ERROR });
      }
      return ok(null);
  }
}

const bucket = () => ({
  upload: async () => ({ data: null, error: WRITE_ERROR }),
  remove: async () => ({ data: null, error: WRITE_ERROR }),
  list: async () => ({ data: [], error: null }),
  getPublicUrl: (p: string) => ({ data: { publicUrl: p.startsWith("/") ? p : `/${p}` } }),
  createSignedUrl: async () => ({ data: { signedUrl: "" }, error: null }),
});

/**
 * Builds the demo client. `readCookie` tells whether the demo session cookie is set;
 * `writeCookie` sets or clears it where that's possible (browser, middleware).
 */
export function createDemoClient(readCookie: () => string | undefined, writeCookie?: (on: boolean) => void) {
  const signedIn = () => readCookie() === "1";
  const session = () => (signedIn() ? { access_token: "demo", token_type: "bearer", user: demoUser() } : null);
  const signIn = async () => {
    writeCookie?.(true);
    return { data: { user: demoUser(), session: { access_token: "demo", user: demoUser() } }, error: null };
  };
  const listeners: ((e: string, s: unknown) => void)[] = [];
  const client = {
    from: (t: string) => new Query(t),
    rpc: (n: string, a?: Record<string, unknown>) => rpc(n, a, signedIn),
    storage: { from: bucket },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: async () => "ok",
    auth: {
      getUser: async () => ({ data: { user: signedIn() ? demoUser() : null }, error: null }),
      getSession: async () => ({ data: { session: session() }, error: null }),
      signInWithPassword: signIn,
      signInWithOtp: async () => ({ data: {}, error: null }),
      verifyOtp: signIn,
      signUp: signIn,
      resend: async () => ({ data: {}, error: null }),
      exchangeCodeForSession: signIn,
      updateUser: async () => ({ data: { user: demoUser() }, error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      signOut: async () => {
        writeCookie?.(false);
        listeners.forEach((l) => l("SIGNED_OUT", null));
        return { error: null };
      },
      onAuthStateChange: (cb: (e: string, s: unknown) => void) => {
        listeners.push(cb);
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
  };
  return client;
}

export function browserDemoClient() {
  const read = () => document.cookie.split("; ").find((c) => c.startsWith(`${DEMO_COOKIE}=`))?.split("=")[1];
  const write = (on: boolean) => {
    document.cookie = on ? `${DEMO_COOKIE}=1; path=/; max-age=86400; samesite=lax` : `${DEMO_COOKIE}=; path=/; max-age=0`;
  };
  return createDemoClient(read, write);
}
