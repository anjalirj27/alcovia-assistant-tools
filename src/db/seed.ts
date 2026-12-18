import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ACTIONS_LOG_PATH, DATA_DIR } from "../config.js";
import { clean, type RawData } from "../data/clean.js";
import { ALL_MODELS, Coaches, Faqs, Parents, ProgressLogs, Roadmaps, Sessions, Students } from "./models.js";

const FILES = ["students", "parents", "coaches", "roadmaps", "sessions", "progress_logs", "faqs"] as const;

function readRaw(): RawData {
  const raw = {} as RawData;
  for (const f of FILES) raw[f] = JSON.parse(readFileSync(resolve(DATA_DIR, `${f}.json`), "utf8"));
  return raw;
}

// Sab collections khaali karo, action log saaf karo, original files phir se load karo
export async function resetDatabase(): Promise<string[]> {
  const { data, issues } = clean(readRaw());
  await Promise.all(ALL_MODELS.map((m) => (m as any).deleteMany({})));
  await Promise.all([
    Students.insertMany(data.students), Parents.insertMany(data.parents), Coaches.insertMany(data.coaches),
    Roadmaps.insertMany(data.roadmaps), Sessions.insertMany(data.sessions),
    ProgressLogs.insertMany(data.progress_logs), Faqs.insertMany(data.faqs),
  ]);
  writeFileSync(ACTIONS_LOG_PATH, "");
  return issues;
}