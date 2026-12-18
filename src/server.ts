import mongoose from "mongoose";
import { MONGO_URL, PORT } from "./config.js";
import { resetDatabase } from "./db/seed.js";
import { app } from "./app.js";

await mongoose.connect(MONGO_URL);
const issues = await resetDatabase();
console.log(`Loaded data, fixed ${issues.length} issues:`);
issues.forEach((i) => console.log(" -", i));
app.listen(PORT, () => console.log(`Alcovia tools running on http://localhost:${PORT}`));