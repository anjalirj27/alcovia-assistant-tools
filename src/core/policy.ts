import { Coaches, Parents, Students, type Student } from "../db/models.js";
import { clarify, forbidden, invalid, notFound } from "./errors.js";

export type Role = "teen" | "parent" | "coach";
export const ROLES: Role[] = ["teen", "parent", "coach"];

export interface Caller {
  id: string;
  role: Role;
  studentIds: string[]; // ye caller kin students ke liye kaam kar sakta hai
}

// 1. Caller asli hai? Aur kin students ka access hai?
export async function resolveCaller(callerId: unknown, role: unknown): Promise<Caller> {
  if (typeof callerId !== "string" || callerId.trim() === "") throw invalid("caller_id is required.");
  if (!ROLES.includes(role as Role)) throw invalid(`role must be one of: ${ROLES.join(", ")}.`);
  const id = callerId.trim().toUpperCase();
  const fail = () => forbidden(`Caller ${callerId} is not a known ${role}.`);

  switch (role as Role) {
    case "teen": {
      const s = await Students.findOne({ student_id: id }).lean();
      if (!s) throw fail();
      return { id, role: "teen", studentIds: [id] };
    }
    case "parent": {
      const p = await Parents.findOne({ parent_id: id }).lean();
      if (!p) throw fail();
      // Sirf wahi link maano jo dono records mein ho
      const linked = await Students.find({ student_id: { $in: p.student_ids }, parent_ids: id }).lean();
      return { id, role: "parent", studentIds: linked.map((s) => s.student_id) };
    }
    case "coach": {
      const c = await Coaches.findOne({ coach_id: id }).lean();
      if (!c) throw fail();
      const assigned = await Students.find({ coach_id: id }).lean();
      return { id, role: "coach", studentIds: assigned.map((s) => s.student_id) };
    }
  }
}

// 2. Kaunsa student? Aur kya access hai?
export async function requireStudent(caller: Caller, studentId: string | undefined): Promise<Student> {
  if (studentId === undefined) {
    if (caller.studentIds.length === 1) return (await Students.findOne({ student_id: caller.studentIds[0]! }).lean())!;
    if (caller.studentIds.length === 0) throw forbidden("This caller is not linked to any student.");
    const options = await Students.find({ student_id: { $in: caller.studentIds } }).sort({ student_id: 1 }).lean();
    throw clarify(
      `student_id is required because this caller can act for ${options.length} students: ` +
        options.map((s) => `${s.student_id} (${s.name})`).join(", ") + ". Ask the user which one they mean.",
    );
  }
  const id = studentId.trim().toUpperCase();
  const student = await Students.findOne({ student_id: id }).lean();
  if (!student) throw notFound(`No student with id ${studentId}. Use list_students to find the right id.`);
  if (!caller.studentIds.includes(id)) throw forbidden(`This caller is not allowed to see or act for student ${id}.`);
  return student;
}

// 3. Chhote rules
export const canSeeInternalNotes = (caller: Caller) => caller.role === "coach";
export const canSeeFaqAudience = (caller: Caller, audience: string) =>
  audience === "all" || (audience === "internal" && caller.role === "coach");