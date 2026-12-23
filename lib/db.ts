import mongoose from "mongoose";

// Register every model up front so `populate()` never fails with
// MissingSchemaError ("Schema hasn't been registered for model ...")
// on serverless cold starts, regardless of which route runs first.
import "@/models/User";
import "@/models/Profile";
import "@/models/Course";
import "@/models/Category";
import "@/models/Section";
import "@/models/SubSection";
import "@/models/RatingAndReview";
import "@/models/CourseProgress";
import "@/models/OTP";
import "@/models/Contact";

declare global {
  var mongoose: { conn: mongoose.Connection | null; promise: Promise<mongoose.Connection> | null };
}

type DohAnswer = { type: number; data: string };
type DohResponse = { Status: number; Answer?: DohAnswer[] };

async function resolveSrvViaDoh(hostname: string) {
  const srvUrl = `https://dns.google/resolve?name=_mongodb._tcp.${encodeURIComponent(hostname)}&type=SRV`;
  const txtUrl = `https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=TXT`;

  const [srvRes, txtRes] = await Promise.all([fetch(srvUrl), fetch(txtUrl)]);
  if (!srvRes.ok) {
    throw new Error(`DNS-over-HTTPS SRV lookup failed with status ${srvRes.status}`);
  }

  const srvJson = (await srvRes.json()) as DohResponse;
  const hosts = (srvJson.Answer ?? [])
    .filter((a) => a.type === 33)
    .map((a) => a.data.trim().split(/\s+/))
    .map((parts) => {
      const port = parts[2];
      const target = parts[3].replace(/\.$/, "");
      return `${target}:${port}`;
    });

  if (hosts.length === 0) {
    throw new Error("DNS-over-HTTPS returned no SRV records");
  }

  const txtJson = txtRes.ok ? ((await txtRes.json()) as DohResponse) : { Status: 0 };
  const txt = (txtJson.Answer ?? [])
    .filter((a) => a.type === 16)
    .map((a) => a.data.replace(/^"|"$/g, ""))
    .join("");

  return { hosts, txt };
}

async function srvToStandardUri(srvUri: string) {
  const parsed = new URL(srvUri);
  const hostname = parsed.hostname;
  const { hosts, txt } = await resolveSrvViaDoh(hostname);

  const params = new URLSearchParams(txt ? txt.replace(/&amp;/g, "&") : "");
  params.set("ssl", "true");
  params.set("retryWrites", "true");
  params.set("w", "majority");
  parsed.searchParams.forEach((value, key) => {
    if (!params.has(key)) params.set(key, value);
  });

  const credentials = parsed.username
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ""}@`
    : "";
  const dbPath = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "/";

  return `mongodb://${credentials}${hosts.join(",")}${dbPath}?${params.toString()}`;
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  const MONGODB_URL = process.env.MONGODB_URL;
  if (!MONGODB_URL) {
    throw new Error(
      "Please define the MONGODB_URL environment variable in .env.local"
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };
    cached.promise = mongoose
      .connect(MONGODB_URL, opts)
      .then((m) => m.connection)
      .catch(async (e: NodeJS.ErrnoException) => {
        const isSrvDnsError =
          MONGODB_URL.startsWith("mongodb+srv://") &&
          (e?.syscall === "querySrv" || e?.code === "ECONNREFUSED" || e?.code === "ENOTFOUND");
        if (!isSrvDnsError) throw e;

        const resolvedUri = await srvToStandardUri(MONGODB_URL);
        const fallback = await mongoose.connect(resolvedUri, opts);
        return fallback.connection;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
