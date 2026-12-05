"use strict";

const crypto = require("node:crypto");

const SUPABASE_URL = "https://dsfhpaopunfectnyhkyq.supabase.co";

const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "tester@example.com",
  password: "correct-horse",
};

const base64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

function fakeJwt(user, expiresAt) {
  const payload = {
    sub: user.id,
    email: user.email,
    role: "authenticated",
    aud: "authenticated",
    exp: expiresAt,
  };
  return `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url(payload)}.sig`;
}

function sessionFor(user) {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: fakeJwt(user, expiresAt),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    refresh_token: "refresh-" + user.id,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email: user.email,
      app_metadata: { provider: "email" },
      user_metadata: {},
      created_at: "2026-01-01T00:00:00Z",
    },
  };
}

// PostgREST filters used by the app: `id=eq.X` and `id=in.(X,Y)`.
function idFilter(params) {
  const value = params.get("id");
  if (!value) return () => true;
  if (value.startsWith("eq.")) {
    const id = value.slice(3);
    return (row) => row.id === id;
  }
  if (value.startsWith("in.(")) {
    const ids = value
      .slice(4, -1)
      .split(",")
      .map((id) => id.replace(/^"|"$/g, ""));
    return (row) => ids.includes(row.id);
  }
  throw new Error("Unsupported id filter: " + value);
}

function project(row, select) {
  if (!select || select === "*") return { ...row };
  return Object.fromEntries(select.split(",").map((col) => [col, row[col]]));
}

class FakeSupabase {
  constructor() {
    this.drafts = [];
    this.requests = [];
    this.failWrites = false;
    this.clock = Date.parse("2026-06-01T10:00:00Z");
  }

  /** Adds a draft owned by the test user and returns it. */
  seedDraft({ title, content }) {
    const row = {
      id: crypto.randomUUID(),
      user_id: USER.id,
      title,
      content,
      updated_at: this.nextTimestamp(),
    };
    this.drafts.push(row);
    return row;
  }

  nextTimestamp() {
    this.clock += 60_000;
    return new Date(this.clock).toISOString();
  }

  async install(context) {
    await context.route(`${SUPABASE_URL}/**`, (route) => this.handle(route));
  }

  async handle(route) {
    const request = route.request();
    const url = new URL(request.url());
    this.requests.push({ method: request.method(), path: url.pathname });

    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: corsHeaders() });
    }
    if (url.pathname.startsWith("/auth/v1/")) return this.handleAuth(route, url);
    if (url.pathname === "/rest/v1/drafts") return this.handleDrafts(route, url);
    return json(route, 404, { message: "Not stubbed: " + url.pathname });
  }

  handleAuth(route, url) {
    const request = route.request();
    if (url.pathname === "/auth/v1/token") {
      const body = request.postDataJSON();
      if (body.email !== USER.email || body.password !== USER.password) {
        return json(route, 400, {
          code: 400,
          error_code: "invalid_credentials",
          msg: "Invalid login credentials",
        });
      }
      return json(route, 200, sessionFor(USER));
    }
    if (url.pathname === "/auth/v1/user") {
      return json(route, 200, sessionFor(USER).user);
    }
    if (url.pathname === "/auth/v1/logout") {
      return route.fulfill({ status: 204, headers: corsHeaders() });
    }
    return json(route, 404, { message: "Not stubbed: " + url.pathname });
  }

  handleDrafts(route, url) {
    const request = route.request();
    const params = url.searchParams;
    const select = params.get("select");
    const single = (request.headers()["accept"] || "").includes(
      "vnd.pgrst.object",
    );
    const matches = idFilter(params);
    if (this.failWrites && request.method() !== "GET")
      return json(route, 500, { message: "Simulated write failure" });
    const respond = (rows, status = 200) => {
      if (!select) return route.fulfill({ status: 204, headers: corsHeaders() });
      const out = rows.map((row) => project(row, select));
      if (!single) return json(route, status, out);
      if (out.length !== 1)
        return json(route, 406, { message: "JSON object requested" });
      return json(route, status, out[0]);
    };

    switch (request.method()) {
      case "GET": {
        const rows = this.drafts.filter(matches);
        if (params.get("order") === "updated_at.desc")
          rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        return respond(rows);
      }
      case "POST": {
        const body = request.postDataJSON();
        const inserted = (Array.isArray(body) ? body : [body]).map((fields) => ({
          id: crypto.randomUUID(),
          updated_at: this.nextTimestamp(),
          ...fields,
        }));
        this.drafts.push(...inserted);
        return respond(inserted, 201);
      }
      case "PATCH": {
        const rows = this.drafts.filter(matches);
        for (const row of rows) Object.assign(row, request.postDataJSON());
        return respond(rows);
      }
      case "DELETE": {
        const rows = this.drafts.filter(matches);
        this.drafts = this.drafts.filter((row) => !rows.includes(row));
        return respond(rows);
      }
    }
    return json(route, 405, { message: "Method not stubbed" });
  }
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  };
}

function json(route, status, body) {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers: corsHeaders(),
    body: JSON.stringify(body),
  });
}

module.exports = { FakeSupabase, USER };
