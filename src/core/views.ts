import { DateTime } from "luxon";
import { NOW } from "../config.js";
import type { Faq, ProgressLog, Session, Student } from "../db/models.js";
import { canSeeInternalNotes, type Caller } from "./policy.js";
import { toIso } from "./time.js";

// phone nahi bhejte
export const studentView = (s: Student) => ({
  student_id: s.student_id, name: s.name, grade: s.grade, coach_id: s.coach_id, status: s.status,
});

// Time nikal gaya par status ab bhi "scheduled" hai (S006)?
// Pata nahi session hua ya nahi, toh "unconfirmed" bolo, jhooth mat bolo.
export function sessionStatus(s: Session): string {
  const started = DateTime.fromJSDate(s.start) <= NOW;
  return started && s.status === "scheduled" ? "unconfirmed" : s.status;
}

// mentor_id nahi bhejte. internal_note sirf coach ko.
export function sessionView(s: Session, caller: Caller) {
  const view: Record<string, unknown> = {
    session_id: s.session_id, student_id: s.student_id, type: s.type, mentor_name: s.mentor_name,
    start: toIso(DateTime.fromJSDate(s.start)), duration_min: s.duration_min,
    status: sessionStatus(s), summary: s.summary_for_family ?? null,
  };
  if (canSeeInternalNotes(caller)) view.internal_note = s.internal_note ?? null;
  return view;
}

// logged_by nahi bhejte
export const progressView = (l: ProgressLog) => ({
  log_id: l.log_id, student_id: l.student_id, date: l.date, text: l.text,
});

export const faqView = (f: Faq) => ({
  faq_id: f.faq_id, question: f.question, answer: f.answer, updated_at: f.updated_at,
});