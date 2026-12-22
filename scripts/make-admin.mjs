import fs from "fs";
import path from "path";
import dns from "dns";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function main() {
  loadEnv();
  const email = (process.argv[2] || "").trim().toLowerCase();
  if (!email) {
    console.error("Usage: npm run make-admin -- <email>");
    process.exit(1);
  }

  const uri = process.env.MONGODB_URL;
  if (!uri) {
    console.error("MONGODB_URL is missing in .env.local");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  } catch (error) {
    if (!/querySrv|ECONNREFUSED|ETIMEOUT|ENOTFOUND/i.test(error.message)) {
      throw error;
    }
    await mongoose.disconnect().catch(() => {});
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  }

  const users = mongoose.connection.collection("users");
  const result = await users.updateOne(
    { email: { $regex: `^${escapeRegex(email)}$`, $options: "i" } },
    { $set: { accountType: "Admin" } }
  );

  if (result.matchedCount === 0) {
    console.error(
      `No user found with email "${email}". Sign up first, then rerun this command.`
    );
  } else {
    console.log(
      `"${email}" is now an Admin. Log out and log back in to use the Admin UI.`
    );
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Failed:", error.message);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
