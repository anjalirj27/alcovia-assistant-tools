import { z } from "zod";
import { ProgressLogs } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { invalid } from "../core/errors.js";
import { parseIsoDate } from "../core/time.js";
import { progressView } from "../core/views.js";
import type { Tool } from "./types.js";

const schema = z.object({
  student_id: z.string().optional(),
  from: z.string().optional(), // YYYY-MM-DD
  to: z.string().optional(),
}).strict();

export const getProgress: Tool<typeof schema> = {
  name: "get_progress",
  description: "Get a student's progress notes, optionally between two dates (YYYY-MM-DD, inclusive).",
  schema,
  handler: async (caller, args) => {
    const student = await requireStudent(caller, args.student_id);
    const from = args.from === undefined ? undefined : parseIsoDate(args.from);
    const to = args.to === undefined ? undefined : parseIsoDate(args.to);
    if (from === null || to === null) throw invalid("from and to must be real dates in YYYY-MM-DD form.");
    if (from && to && from > to) throw invalid("from must be on or before to.");

    const date: Record<string, string> = {};
    if (from) date.$gte = from;
    if (to) date.$lte = to;
    const filter = { student_id: student.student_id, ...(from || to ? { date } : {}) };
    const rows = await ProgressLogs.find(filter).sort({ date: 1 }).lean();
    return { entries: rows.map(progressView) };
  },
};