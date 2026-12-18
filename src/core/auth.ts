import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { forbidden } from "./errors.js";

const SECRET = process.env.JWT_SECRET ?? "dev-secret";

// Demo ke liye token banana. Asli app mein login service ye karegi.
export const signToken = (caller_id: string, role: string) =>
  jwt.sign({ caller_id, role }, SECRET, { expiresIn: "1h" });

// Header hai toh token verify karo aur caller wahi se lo
export function jwtCaller(req: Request, _res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return next(); // optional: purana tareeka
  try {
    const p = jwt.verify(h.slice(7), SECRET) as { caller_id: string; role: string };
    req.body = { ...req.body, caller_id: p.caller_id, role: p.role }; // body ka caller overwrite
    next();
  } catch {
    next(forbidden("Invalid or expired token."));
  }
}

// Har caller ko 1 minute mein max 60 calls
export const limiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  keyGenerator: (req) => String(req.body?.caller_id ?? req.ip),
  handler: (_req, res) =>
    res.status(429).json({ ok: false, error: { code: "rate_limited", message: "Too many calls. Wait a minute and try again." } }),
});