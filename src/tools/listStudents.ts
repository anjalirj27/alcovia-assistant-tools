import { z } from "zod";
import { Students } from "../db/models.js";
import { studentView } from "../core/views.js";
import type { Tool } from "./types.js";

const schema = z.object({
  name: z.string().trim().min(1).optional(), // part of the name, case does not matter
}).strict();

export const listStudents: Tool<typeof schema> = {
  name: "list_students",
  description: "List the students this caller can act for. Optional name filters by part of the name, ignoring case " +
    "(e.g. \"ishaan\"). Use it first to find a student_id. An empty list means no match, not an error.",
  schema,
  handler: async (caller, args) => {
    const rows = await Students.find({ student_id: { $in: caller.studentIds } })
      .sort({ student_id: 1 }).lean();
    const q = args.name?.toLowerCase();
    const matches = q ? rows.filter((s) => s.name.toLowerCase().includes(q)) : rows;
    return { students: matches.map(studentView) };
  },
};