import { z } from "zod";
import { NOW } from "../config.js";
import { Tasks, nextId } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { logAction } from "../core/audit.js";
import type { Tool } from "./types.js";

const schema = z.object({
  student_id: z.string().optional(),
  reason: z.string().trim().min(2).max(50),     // jaise "mentor_change"
  summary: z.string().trim().min(10).max(1000), // coach ke liye poori baat
}).strict();

export const escalateToCoach: Tool<typeof schema> = {
  name: "escalate_to_coach",
  description:
    "Create a task for the student's coach when the assistant cannot help: mentor change, " +
    "reschedule limit reached, refunds, complaints. Summarise the request in plain words.",
  schema,
  handler: async (caller, args) => {
    const student = await requireStudent(caller, args.student_id);
    const task = await Tasks.create({
      task_id: await nextId("task", "T"),
      student_id: student.student_id,
      coach_id: student.coach_id, // hamesha student ka apna coach
      reason: args.reason,
      summary: args.summary,
      created_by: caller.id,
      created_by_role: caller.role,
      created_at: NOW.toJSDate(),
    });
    logAction(caller, "escalate_to_coach", { task_id: task.task_id, student_id: student.student_id, reason: args.reason });
    return { task: { task_id: task.task_id, student_id: task.student_id, coach_id: task.coach_id, reason: task.reason } };
  },
};