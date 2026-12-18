import { z } from "zod";
import { Roadmaps } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { notFound } from "../core/errors.js";
import type { Tool } from "./types.js";

const schema = z.object({ student_id: z.string().optional() }).strict();

export const getRoadmap: Tool<typeof schema> = {
  name: "get_roadmap",
  description: "Get a student's goals and milestones.",
  schema,
  handler: async (caller, args) => {
    const student = await requireStudent(caller, args.student_id);
    const r = await Roadmaps.findOne({ student_id: student.student_id }).lean();
    if (!r) throw notFound(`${student.name} does not have a roadmap yet. Tell the user it has not been created.`);
    return { student_id: r.student_id, updated_at: r.updated_at, goals: r.goals };
  },
};