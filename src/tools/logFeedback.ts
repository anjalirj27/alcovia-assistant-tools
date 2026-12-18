import { z } from "zod";
import { NOW } from "../config.js";
import { Feedbacks, nextId } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { logAction } from "../core/audit.js";
import type { Tool } from "./types.js";

const schema = z.object({
  student_id: z.string().optional(),
  text: z.string().trim().min(3).max(2000),
}).strict();

export const logFeedback: Tool<typeof schema> = {
  name: "log_feedback",
  description: "Save feedback about a session, workshop or the programme, in the user's own words.",
  schema,
  handler: async (caller, args) => {
    const student = await requireStudent(caller, args.student_id);
    const fb = await Feedbacks.create({
      feedback_id: await nextId("feedback", "FB"),
      student_id: student.student_id,
      text: args.text,
      created_by: caller.id,
      created_by_role: caller.role,
      created_at: NOW.toJSDate(),
    });
    logAction(caller, "log_feedback", { feedback_id: fb.feedback_id, student_id: student.student_id });
    return { feedback: { feedback_id: fb.feedback_id, student_id: fb.student_id } };
  },
};