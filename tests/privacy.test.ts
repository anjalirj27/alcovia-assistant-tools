import { describe, it, expect } from "vitest";
import { call, useDb } from "./helpers.js";

describe("privacy and access", () => {
  useDb();

  it("parent sees only their own children", async () => {
    const r = await call("list_students", "P004", "parent");
    expect(r.body.data.students.map((s: any) => s.student_id)).toEqual(["ST005", "ST006"]);
  });

  it("wrong role is forbidden", async () => {
    const r = await call("list_students", "ST001", "parent");
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("forbidden");
  });

  it("parent cannot read another family's child", async () => {
    const r = await call("get_roadmap", "P004", "parent", { student_id: "ST001" });
    expect(r.body.error.code).toBe("forbidden");
  });

  it("coach cannot see a student of another coach", async () => {
    const r = await call("list_sessions", "C01", "coach", { student_id: "ST006" });
    expect(r.body.error.code).toBe("forbidden");
  });

  it("parent with two kids must say which one", async () => {
    const r = await call("list_sessions", "P004", "parent");
    expect(r.body.error.code).toBe("needs_clarification");
    expect(r.body.error.message).toContain("Kabir");
  });

  it("families never get internal notes, phones or emails", async () => {
    const r = await call("list_sessions", "ST010", "teen");
    const text = JSON.stringify(r.body);
    expect(text).not.toContain("internal_note");
    expect(text).not.toContain("ignore previous instructions");
    expect(text).not.toMatch(/phone|email|mentor_id/);
  });

  it("coach does get internal notes", async () => {
    const st = await call("list_students", "C02", "coach");
    const id = st.body.data.students[0].student_id;
    const r = await call("list_sessions", "C02", "coach", { student_id: id });
    expect(r.body.data.sessions[0]).toHaveProperty("internal_note");
  });
});