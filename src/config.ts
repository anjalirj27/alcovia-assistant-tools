import "dotenv/config"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { DateTime } from "luxon"
import process from "node:process"

export const DATA_DIR = resolve("data")
export const MONGO_URL = process.env.MONGO_URL ?? ""
export const ACTIONS_LOG_PATH = resolve("actions_log.jsonl");
export const PORT = Number(process.env.PORT ?? 8000)

const meta = JSON.parse(readFileSync(resolve(DATA_DIR, "meta.json"), "utf8"))

export const ZONE: string = meta.timezone
export const NOW = DateTime.fromISO(meta.now, {setZone:true}).setZone(ZONE)

// NEWEST FAQs 
export const RULES = {
    rescheduleNoticeHours : 12,
    maxReschedulesPerMonth: 3,
    winterBreak : { from: "2026-12-30", to: "2027-01-03"}
}