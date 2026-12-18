import { z } from "zod";
import type { Tool } from "./types.js";
import { listStudents } from "./listStudents.js";
import { getRoadmap } from "./getRoadmap.js";
import { listSessions } from "./listSessions.js";
import { getProgress } from "./getProgress.js";
import { searchFaqs } from "./searchFaqs.js";
import { rescheduleSession } from "./rescheduleSession.js";
import { escalateToCoach } from "./escalateToCoach.js";
import { logFeedback } from "./logFeedback.js";

export const TOOLS: Tool[] = [listStudents, getRoadmap, listSessions, getProgress, searchFaqs, rescheduleSession, escalateToCoach, logFeedback];
export const toolByName = new Map(TOOLS.map((t) => [t.name, t]));

export const toolCatalog = () =>
  TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: z.toJSONSchema(t.schema) }));