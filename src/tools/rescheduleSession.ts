import { z } from "zod";
import { DateTime } from "luxon";
import { NOW, RULES, ZONE } from "../config.js";
import { Sessions } from "../db/models.js";
import { requireStudent } from "../core/policy.js";
import { invalid, notFound } from "../core/errors.js";
import { parseDateTime, toIso } from "../core/time.js";
import { sessionView } from "../core/views.js";
import { logAction } from "../core/audit.js";
import type { Tool } from "./types.js";

const schema = z.object({
  session_id: z.string(),
  new_datetime: z.string(), // jaise 2026-12-28T17:30:00+05:30
}).strict();

export const rescheduleSession: Tool<typeof schema> = {
  name: "reschedule_session",
  description:
    "Move a scheduled session to a new date and time. Needs 12 hours' notice for both times, " +
    "max 3 reschedules per student per month, no sessions 30 Dec to 3 Jan. Confirm with the user before calling.",
  schema,
  handler: async (caller, args) => {
    // 1. Session hai? Caller ka access hai?
    const id = args.session_id.trim().toUpperCase();
    const session = await Sessions.findOne({ session_id: id }).lean();
    if (!session) throw notFound(`No session ${args.session_id}. Use list_sessions to find the id.`);
    await requireStudent(caller, session.student_id);

    // 2. Purana session abhi badla ja sakta hai?
    const oldStart = DateTime.fromJSDate(session.start);
    const minNotice = NOW.plus({ hours: RULES.rescheduleNoticeHours });
    if (session.status !== "scheduled") throw invalid(`Session ${id} is ${session.status}; only scheduled sessions can be moved.`);
    if (oldStart <= NOW) throw invalid(`Session ${id} has already started or passed.`);
    if (oldStart < minNotice) throw invalid(`Session ${id} starts in less than ${RULES.rescheduleNoticeHours} hours, too late to reschedule. Suggest contacting the coach.`);

    // 3. Naya time sahi hai?
    const newStart = parseDateTime(args.new_datetime);
    if (!newStart) throw invalid("new_datetime must be a date and time, e.g. 2026-12-28T17:30:00+05:30.");
    if (newStart < minNotice) throw invalid(`The new time must be at least ${RULES.rescheduleNoticeHours} hours from now.`);
    if (+newStart === +oldStart) throw invalid("The new time is the same as the current time.");
    const day = newStart.setZone(ZONE).toISODate()!;
    if (day >= RULES.winterBreak.from && day <= RULES.winterBreak.to) {
      throw invalid(`No sessions during the winter break (${RULES.winterBreak.from} to ${RULES.winterBreak.to}). Pick another date.`);
    }

    // 4. Student ke kisi aur session se takraav?
    const newEnd = newStart.plus({ minutes: session.duration_min });
    const others = await Sessions.find({ student_id: session.student_id, session_id: { $ne: id }, status: "scheduled" }).lean();
    const clash = others.find((o) => {
      const s = DateTime.fromJSDate(o.start);
      return s < newEnd && newStart < s.plus({ minutes: o.duration_min });
    });
    if (clash) throw invalid(`That time overlaps session ${clash.session_id} at ${toIso(DateTime.fromJSDate(clash.start))}.`);

    // 5. Is mahine ki limit
    const monthStart = NOW.startOf("month").toJSDate();
    const all = await Sessions.find({ student_id: session.student_id }).lean();
    const used = all.flatMap((s) => s.reschedules).filter((r) => r.at >= monthStart).length;
    if (used >= RULES.maxReschedulesPerMonth) {
      throw invalid(`This student has already used ${used} of ${RULES.maxReschedulesPerMonth} reschedules this month. Suggest escalate_to_coach.`);
    }

    // 6. Save + log
    const updated = await Sessions.findOneAndUpdate(
      { session_id: id },
      { $set: { start: newStart.toJSDate() },
        $push: { reschedules: { at: NOW.toJSDate(), from: session.start, to: newStart.toJSDate(), by: caller.id } } },
      { returnDocument: "after" },
    ).lean();
    logAction(caller, "reschedule_session", { session_id: id, from: toIso(oldStart), to: toIso(newStart) });
    return { session: sessionView(updated!, caller) };
  },
};