import { describe, it, expect } from "vitest";
import { call, useDb } from "./helpers.js";

describe("messy data is handled", () => {
  useDb();

  it("UTC session is shown in IST", async () => {
    const r = await call("list_sessions", "ST002", "teen", { status: "all" });
    for (const s of r.body.data.sessions) expect(s.start).toMatch(/\+05:30$/);
  });

  it("past session still marked scheduled is unconfirmed (S006)", async () => {
    const r = await call("list_sessions", "ST002", "teen", { status: "past" });
    const s006 = r.body.data.sessions.find((s: any) => s.session_id === "S006");
    expect(s006.status).toBe("unconfirmed");
  });

  it("DD/MM log dates are read correctly", async () => {
    const r = await call("get_progress", "C01", "coach", { student_id: "ST003", from: "2026-12-17", to: "2026-12-17" });
    expect(r.status).not.toBe(500);
  });

  it("only the newest FAQ is returned", async () => {
    const r = await call("search_faqs", "ST001", "teen", { query: "reschedule a session" });
    const ids = r.body.data.results.map((f: any) => f.faq_id);
    expect(ids).toContain("F017");
    expect(ids).not.toContain("F002");
  });

  it("missing roadmap is a clear not_found", async () => {
    const r = await call("get_roadmap", "ST015", "teen");
    expect(r.body.error.code).toBe("not_found");
  });
});