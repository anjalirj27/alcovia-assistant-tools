import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import request from "supertest";
import { app } from "../src/app.js";
import { ACTIONS_LOG_PATH } from "../src/config.js";
import { call, useDb } from "./helpers.js";

const ids = (r: any) => r.body.data.students.map((s: any) => s.student_id);
const move = (caller: string, session_id: string, new_datetime: string) =>
  call("reschedule_session", caller, "parent", { session_id, new_datetime });

describe("list_students name filter", () => {
  useDb();

  it("filters by part of the name, ignoring case", async () => {
    expect(ids(await call("list_students", "P004", "parent", { name: "KABIR" }))).toEqual(["ST005"]);
  });

  it("matches a name stored with extra spaces and lowercase (ST011)", async () => {
    expect(ids(await call("list_students", "C02", "coach", { name: "Aarav" }))).toEqual(["ST003", "ST011"]);
  });

  it("never finds a student the caller cannot act for", async () => {
    const r = await call("list_students", "P001", "parent", { name: "Kabir" });
    expect(r.body).toEqual({ ok: true, data: { students: [] } });
  });
});

describe("reschedule refusals", () => {
  useDb();

  it("a cancelled session cannot be moved (S009)", async () => {
    const r = await move("P005", "S009", "2026-12-27T17:00:00+05:30");
    expect(r.body.error.code).toBe("invalid_request");
  });

  it("a parent cannot move another family's session", async () => {
    const r = await move("P004", "S005", "2026-12-28T17:30:00+05:30");
    expect(r.body.error.code).toBe("forbidden");
  });

  it("a new time that overlaps the student's other session is refused", async () => {
    const r = await move("P014", "S005", "2026-12-26T18:15:00+05:30"); // S067 is 18:00-18:45
    expect(r.body.error.code).toBe("invalid_request");
  });

  it("the 4th reschedule in a month is refused", async () => {
    for (const t of ["2026-12-28T17:30:00+05:30", "2026-12-27T16:30:00+05:30", "2026-12-28T16:30:00+05:30"]) {
      expect((await move("P014", "S005", t)).body.ok).toBe(true);
    }
    const r = await move("P014", "S067", "2026-12-27T18:00:00+05:30");
    expect(r.body.error.code).toBe("invalid_request");
  });

  it("a refused action is not written to the log", async () => {
    await move("P014", "S005", "2026-12-31T17:30:00+05:30");
    expect(readFileSync(ACTIONS_LOG_PATH, "utf8")).toBe("");
  });
});

describe("internal FAQs and reset", () => {
  useDb();

  it("teens never get internal FAQs, coaches do", async () => {
    const teen = await call("search_faqs", "ST001", "teen", { query: "retention discount" });
    expect(teen.body.data.results.map((f: any) => f.faq_id)).not.toContain("F020");
    const coach = await call("search_faqs", "C01", "coach", { query: "retention discount" });
    expect(coach.body.data.results[0].faq_id).toBe("F020");
  });

  it("actions are logged and /reset clears the log and the data", async () => {
    await move("P014", "S005", "2026-12-28T17:30:00+05:30");
    expect(readFileSync(ACTIONS_LOG_PATH, "utf8").trim().split("\n")).toHaveLength(1);

    const reset = await request(app).post("/reset");
    expect(reset.body.ok).toBe(true);
    expect(readFileSync(ACTIONS_LOG_PATH, "utf8")).toBe("");
    const list = await call("list_sessions", "P014", "parent", { student_id: "ST014", status: "upcoming" });
    const s = list.body.data.sessions.find((x: any) => x.session_id === "S005");
    expect(s.start).toBe("2026-12-29T16:30:00+05:30");
  });

  it("/auth/token without a body is invalid_request, not a crash", async () => {
    const r = await request(app).post("/auth/token");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("invalid_request");
  });
});
