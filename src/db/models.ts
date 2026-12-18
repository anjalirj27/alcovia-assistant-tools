import mongoose, { Schema } from "mongoose";

const opts = { versionKey: false } as const; // "__v" field mat banao
const model = <T>(name: string, schema: Schema<T>) => mongoose.model<T>(name, schema);

export interface Student {
  student_id: string; name: string; grade: number; coach_id: string;
  parent_ids: string[]; status: string; joined_on: string; phone?: string;
}
export const Students = model("Student", new Schema<Student>({
  student_id: { type: String, unique: true }, name: String, grade: Number, coach_id: String,
  parent_ids: [String], status: String, joined_on: String, phone: String,
}, opts));

export interface Parent { parent_id: string; name: string; student_ids: string[]; phone?: string; email?: string }
export const Parents = model("Parent", new Schema<Parent>({
  parent_id: { type: String, unique: true }, name: String, student_ids: [String], phone: String, email: String,
}, opts));

export interface Coach { coach_id: string; name: string; email?: string; student_ids: string[] }
export const Coaches = model("Coach", new Schema<Coach>({
  coach_id: { type: String, unique: true }, name: String, email: String, student_ids: [String],
}, opts));

export interface Milestone { milestone_id: string; title: string; status: string; due_date: string }
export interface Goal { goal_id: string; title: string; milestones: Milestone[] }
export interface Roadmap { student_id: string; updated_at: string; goals: Goal[] }
export const Roadmaps = model("Roadmap", new Schema<Roadmap>({
  student_id: { type: String, unique: true }, updated_at: String,
  goals: [{ _id: false, goal_id: String, title: String,
    milestones: [{ _id: false, milestone_id: String, title: String, status: String, due_date: String }] }],
}, opts));

export interface Reschedule { at: Date; from: Date; to: Date; by: string }
export interface Session {
  session_id: string; student_id: string; mentor_id: string; mentor_name: string; type: string;
  start: Date; duration_min: number; status: string;
  internal_note: string | null; summary_for_family: string | null; reschedules: Reschedule[];
}
export const Sessions = model("Session", new Schema<Session>({
  session_id: { type: String, unique: true }, student_id: { type: String, index: true },
  mentor_id: String, mentor_name: String, type: String, start: Date, duration_min: Number, status: String,
  internal_note: { type: String, default: null }, summary_for_family: { type: String, default: null },
  reschedules: [{ _id: false, at: Date, from: Date, to: Date, by: String }],
}, opts));

export interface ProgressLog { log_id: string; student_id: string; date: string; text: string; logged_by: string }
export const ProgressLogs = model("ProgressLog", new Schema<ProgressLog>({
  log_id: { type: String, unique: true }, student_id: { type: String, index: true },
  date: String, text: String, logged_by: String,
}, opts));

export interface Faq {
  faq_id: string; question: string; answer: string; category: string; updated_at: string; audience: string;
  superseded_by: string | null;
}
export const Faqs = model("Faq", new Schema<Faq>({
  faq_id: { type: String, unique: true }, question: String, answer: String, category: String,
  updated_at: String, audience: String, superseded_by: { type: String, default: null },
}, opts));

export interface Task {
  task_id: string; student_id: string; coach_id: string; reason: string; summary: string;
  created_by: string; created_by_role: string; created_at: Date;
}
export const Tasks = model("Task", new Schema<Task>({
  task_id: { type: String, unique: true }, student_id: String, coach_id: String, reason: String,
  summary: String, created_by: String, created_by_role: String, created_at: Date,
}, opts));

export interface Feedback {
  feedback_id: string; student_id: string; text: string;
  created_by: string; created_by_role: string; created_at: Date;
}
export const Feedbacks = model("Feedback", new Schema<Feedback>({
  feedback_id: { type: String, unique: true }, student_id: String, text: String,
  created_by: String, created_by_role: String, created_at: Date,
}, opts));

// T-0001, FB-0001 jaise ids banane ke liye counter
export const Counters = model("Counter", new Schema<{ _id: string; seq: number }>({ _id: String, seq: Number }, opts));

export async function nextId(name: string, prefix: string): Promise<string> {
  const c = await Counters.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return `${prefix}-${String(c!.seq).padStart(4, "0")}`;
}

export const ALL_MODELS = [Students, Parents, Coaches, Roadmaps, Sessions, ProgressLogs, Faqs, Tasks, Feedbacks, Counters];