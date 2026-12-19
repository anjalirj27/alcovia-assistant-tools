import express, { type NextFunction, type Request, type Response } from "express";
import { ToolError, invalid, notFound } from "./core/errors.js";
import { resolveCaller } from "./core/policy.js";
import { resetDatabase } from "./db/seed.js";
import { toolByName, toolCatalog } from "./tools/registry.js";
import { jwtCaller, limiter, signToken } from "./core/auth.js";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const app = express();
app.use(express.json());

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
app.use(express.static(PUBLIC_DIR));
app.get("/", (_req, res) => res.sendFile(join(PUBLIC_DIR, "index.html")));

app.post("/auth/token", (req, res) => {
  if (!req.body?.caller_id || !req.body?.role) throw invalid("caller_id and role are required.");
  res.json({ ok: true, data: { token: signToken(req.body.caller_id, req.body.role) } });
});

app.use("/tools", jwtCaller);
if (process.env.RATE_LIMIT === "1") app.use("/tools", limiter);

app.get("/tools", (_req, res) => {
  res.json({ ok: true, data: { tools: toolCatalog() } });
});

app.post("/tools/:name", async (req, res) => {
  const tool = toolByName.get(req.params.name);
  if (!tool) throw notFound(`Unknown tool ${req.params.name}. Call GET /tools for the list.`);

  const { caller_id, role, args = {} } = req.body ?? {};
  const caller = await resolveCaller(caller_id, role);           // 1. kaun hai?
  const parsed = tool.schema.safeParse(args);                     // 2. args sahi hain?
  if (!parsed.success) throw invalid(parsed.error.issues.map((i) => `${i.path.join(".") || "args"}: ${i.message}`).join("; "));
  const data = await tool.handler(caller, parsed.data);           // 3. kaam karo
  res.json({ ok: true, data });
});

app.post("/reset", async (_req, res) => {
  const issues = await resetDatabase();
  res.json({ ok: true, data: { reset: true, data_issues_fixed: issues.length } });
});

// Saare errors yahan aate hain
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ToolError) {
    return res.status(err.httpStatus).json({ ok: false, error: { code: err.code, message: err.message } });
  }
  if (err instanceof SyntaxError) {
    return res.status(400).json({ ok: false, error: { code: "invalid_request", message: "Body must be valid JSON." } });
  }
  console.error(err);
  res.status(500).json({ ok: false, error: { code: "internal", message: "Something went wrong." } });
});