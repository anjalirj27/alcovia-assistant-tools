import { z } from "zod";
import { Faqs } from "../db/models.js";
import { canSeeFaqAudience } from "../core/policy.js";
import { faqView } from "../core/views.js";
import type { Tool } from "./types.js";

const schema = z.object({ query: z.string().trim().min(2) }).strict();
const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const STOP = new Set(["a", "an", "the", "is", "are", "do", "how", "what", "can", "i", "my", "to", "of", "for", "in"]);

export const searchFaqs: Tool<typeof schema> = {
  name: "search_faqs",
  description: "Search programme FAQs (sessions, fees, rescheduling, holidays). Returns up to 3 best matches.",
  schema,
  handler: async (caller, args) => {
    const q = words(args.query).filter((w) => !STOP.has(w));
    const all = await Faqs.find({ superseded_by: null }).lean();
    const results = all
      .filter((f) => canSeeFaqAudience(caller, f.audience))
      .map((f) => {
        const text = new Set(words(`${f.question} ${f.answer} ${f.category}`));
        return { f, score: q.filter((w) => text.has(w)).length };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => faqView(x.f));
    return { results };
  },
};