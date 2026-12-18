import { DateTime } from "luxon";
import { parseLooseDate } from "../core/time.js";
import type { Coach, Faq, Parent, ProgressLog, Roadmap, Session, Student } from "../db/models.js";

export interface RawData {
  students: any[]; parents: any[]; coaches: any[]; roadmaps: any[];
  sessions: any[]; progress_logs: any[]; faqs: any[];
}
export interface CleanData {
  students: Student[]; parents: Parent[]; coaches: Coach[]; roadmaps: Roadmap[];
  sessions: Session[]; progress_logs: ProgressLog[]; faqs: Faq[];
}

const normId = (id: unknown) => String(id ?? "").trim().toUpperCase();
const normText = (t: unknown): string | null => {
  if (t === null || t === undefined) return null;
  const s = String(t).trim();
  return s === "" ? null : s;
};

// Har id ka pehla record rakho, duplicate hatao aur log karo
function dedupe<T>(rows: T[], key: (r: T) => string, label: string, issues: string[]): T[] {
  const seen = new Map<string, string>();
  const out: T[] = [];
  for (const r of rows) {
    const k = key(r);
    const json = JSON.stringify(r);
    if (seen.has(k)) {
      issues.push(`${label} ${k}: duplicate row dropped${seen.get(k) === json ? " (identical)" : " (DIFFERENT content, first kept)"}`);
      continue;
    }
    seen.set(k, json);
    out.push(r);
  }
  return out;
}

export function clean(raw: RawData): { data: CleanData; issues: string[] } {
  const issues: string[] = [];

  const students: Student[] = dedupe(raw.students, (s) => normId(s.student_id), "student", issues).map((s) => {
    const name = String(s.name).trim();
    if (name !== s.name) issues.push(`student ${s.student_id}: name had surrounding spaces`);
    return { ...s, student_id: normId(s.student_id), name, coach_id: normId(s.coach_id), parent_ids: s.parent_ids.map(normId) };
  });
  const parents: Parent[] = raw.parents.map((p) => ({ ...p, parent_id: normId(p.parent_id), student_ids: p.student_ids.map(normId) }));
  const coaches: Coach[] = raw.coaches.map((c) => ({ ...c, coach_id: normId(c.coach_id), student_ids: c.student_ids.map(normId) }));

  const roadmaps: Roadmap[] = raw.roadmaps.map((r) => ({ ...r, student_id: normId(r.student_id) }));
  for (const s of students) {
    if (!roadmaps.some((r) => r.student_id === s.student_id)) issues.push(`student ${s.student_id}: has no roadmap`);
  }

  const sessions: Session[] = dedupe(raw.sessions, (s) => normId(s.session_id), "session", issues).map((s) => {
    const start = DateTime.fromISO(s.start, { setZone: true });
    if (!start.isValid) throw new Error(`session ${s.session_id}: unreadable start ${s.start}`);
    if (!s.start.endsWith("+05:30")) issues.push(`session ${s.session_id}: start ${s.start} was not in IST; converted`);
    return {
      session_id: normId(s.session_id), student_id: normId(s.student_id), mentor_id: s.mentor_id,
      mentor_name: s.mentor_name, type: s.type, start: start.toJSDate(), duration_min: s.duration_min,
      status: s.status, internal_note: normText(s.internal_note), summary_for_family: normText(s.summary_for_family),
      reschedules: [],
    };
  });

  const progress_logs: ProgressLog[] = dedupe(raw.progress_logs, (l) => normId(l.log_id), "log", issues).map((l) => {
    const date = parseLooseDate(l.date);
    if (!date) throw new Error(`log ${l.log_id}: unreadable date ${l.date}`);
    if (date !== l.date) issues.push(`log ${l.log_id}: date ${l.date} read as ${date}`);
    if (normId(l.student_id) !== l.student_id) issues.push(`log ${l.log_id}: student id ${l.student_id} normalised`);
    return { ...l, log_id: normId(l.log_id), student_id: normId(l.student_id), date };
  });

  // Same sawaal ke kai FAQs: newest jeetega, purane "superseded" mark honge
  const faqs: Faq[] = raw.faqs.map((f) => ({ ...f, superseded_by: null }));
  const byQuestion = new Map<string, Faq[]>();
  for (const f of faqs) {
    const k = f.question.trim().toLowerCase();
    byQuestion.set(k, [...(byQuestion.get(k) ?? []), f]);
  }
  for (const group of byQuestion.values()) {
    if (group.length < 2) continue;
    const newest = group.reduce((a, b) => (b.updated_at > a.updated_at ? b : a));
    for (const f of group) {
      if (f === newest) continue;
      f.superseded_by = newest.faq_id;
      issues.push(`faq ${f.faq_id}: superseded by newer ${newest.faq_id}`);
    }
  }

  return { data: { students, parents, coaches, roadmaps, sessions, progress_logs, faqs }, issues };
}