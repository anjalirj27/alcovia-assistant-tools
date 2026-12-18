import mongoose from "mongoose";
import request from "supertest";
import { beforeAll, beforeEach, afterAll } from "vitest";
import { app } from "../src/app.js";
import { MONGO_URL } from "../src/config.js";
import { resetDatabase } from "../src/db/seed.js";

export function useDb() {
  beforeAll(async () => { await mongoose.connect(MONGO_URL); });
  beforeEach(async () => { await resetDatabase(); }); // har test fresh data se
  afterAll(async () => { await mongoose.disconnect(); });
}

export const call = (tool: string, caller_id: string, role: string, args: object = {}) =>
  request(app).post(`/tools/${tool}`).send({ caller_id, role, args });