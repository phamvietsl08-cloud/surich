import { execSync } from "child_process";

const pooledUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";

const directUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  pooledUrl;

function run(cmd, extraEnv = {}) {
  console.log(`\n[vercel-build] Running: ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
}

run("npx prisma generate");

if (
  directUrl.startsWith("postgres://") ||
  directUrl.startsWith("postgresql://")
) {
  console.log("[vercel-build] PostgreSQL detected — syncing schema & starter data...");
  run("npx prisma db push --skip-generate", { DATABASE_URL: directUrl });
  run("npx tsx prisma/seed.ts", { DATABASE_URL: directUrl });
} else {
  console.log(
    "[vercel-build] No PostgreSQL DATABASE_URL detected yet — skipping db push & seed during build."
  );
}

run("npx next build");
