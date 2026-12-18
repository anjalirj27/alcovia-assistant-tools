import { describe, it, expect } from "vitest";
import { call, useDb } from "./helpers.js";

const move = (session_id: string, new_datetime: string) =>
  call("reschedule_session", "P014", "parent", { session_id, new_datetime });

describe("actions", () => {
  useDb();

  it("reschedules and the change is visible later", async () => {
    const r = await move("S005", "2026-12-28T17:30:00+05:30");
    expect(r.body.ok).toBe(true);
    const list = await call("list_sessions", "P014", "parent", { status: "upcoming" });
    const s = list.body.data.sessions.find((x: any) => x.session_id === "S005");
    expect(s.start).toBe("2026-12-28T17:30:00+05:30");
  });

  it("blocks the winter break", async () => {
    const r = await move("S005", "2026-12-31T17:30:00+05:30");
    expect(r.body.error.code).toBe("invalid_request");
  });

  it("blocks a new time less than 12 hours away", async () => {
    const r = await move("S005", "2026-12-21T15:00:00+05:30");
    expect(r.body.error.code).toBe("invalid_request");
  });

  it("escalation goes to the student's own coach", async () => {
    const r = await call("escalate_to_coach", "P009", "parent", {
      student_id: "ST009", reason: "mentor_change", summary: "Timings clash with school.",
    });
    expect(r.body.data.task).toMatchObject({ task_id: "T-0001", coach_id: "C02" });
  });

  it("feedback gets an id", async () => {
    const r = await call("log_feedback", "ST010", "teen", { text: "Workshop was too fast." });
    expect(r.body.data.feedback.feedback_id).toBe("FB-0001");
  });

  it("extra args are rejected", async () => {
    const r = await call("list_students", "P001", "parent", { hack: true });
    expect(r.body.error.code).toBe("invalid_request");
  });
});