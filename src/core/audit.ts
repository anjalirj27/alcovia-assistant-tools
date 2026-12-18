import { appendFileSync } from "node:fs";
import { ACTIONS_LOG_PATH, NOW } from "../config.js";
import type { Caller } from "./policy.js";

// Har action ki ek JSON line. Brief yahi audit trail maangta hai.
export function logAction(caller: Caller, tool: string, details: Record<string, unknown>) {
  const line = { at: NOW.toISO(), caller_id: caller.id, role: caller.role, tool, ...details };
  appendFileSync(ACTIONS_LOG_PATH, JSON.stringify(line) + "\n");
}