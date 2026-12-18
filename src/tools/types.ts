import type { z } from "zod";
import type { Caller } from "../core/policy.js";

export interface Tool<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string; // AI isi ko padh kar decide karta hai tool kab use kare
  schema: S;           // args ka shape
  handler: (caller: Caller, args: z.infer<S>) => Promise<unknown>;
}