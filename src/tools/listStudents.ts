import { z } from "zod";
import { Students } from "../db/models.js";
import { studentView } from "../core/views.js";
import type { Tool } from "./types.js";

const schema = z.object({}).strict();

export const listStudents: Tool<typeof schema> = {
  name: "list_students",
  description: "List the students this caller can see. Use it first to find a student_id.",
  schema,
  handler: async (caller) => {
    const rows = await Students.find({ student_id: { $in: caller.studentIds } })
      .sort({ student_id: 1 }).lean();
    return { students: rows.map(studentView) };
  },
};