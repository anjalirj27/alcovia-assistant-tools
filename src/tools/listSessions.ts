import { z } from "zod";
import { DateTime } from "luxon";
import { NOW } from "../config.js";
import { Sessions } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { sessionView } from "../core/views.js";
import type { Tool } from "./types.js";

const schema = z.object({
  student_id: z.string().optional(),
  status: z.enum(["upcoming", "past", "all"]).default("all"),
}).strict();

export const listSessions: Tool<typeof schema> = {
  name: "list_sessions",
  description: "List a student's sessions. status: upcoming (future and scheduled), past, or all.",
  schema,
  handler: async (caller, args) => {
    const student = await requireStudent(caller, args.student_id);
    const now = NOW.toJSDate();
    const filter: Record<string, unknown> = { student_id: student.student_id };
    if (args.status === "upcoming") Object.assign(filter, { start: { $gt: now }, status: "scheduled" });
    if (args.status === "past") filter.start = { $lte: now };
    const rows = await Sessions.find(filter).sort({ start: 1 }).lean();
    return { sessions: rows.map((s) => sessionView(s, caller)) };
  },
};