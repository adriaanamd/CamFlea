import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "..");
const sourceDir = resolve(repositoryRoot, process.env.SUPABASE_WORKDIR || "camflea-supabase");
const functionsRoot = resolve(sourceDir, "functions");
const projectRef = process.env.SUPABASE_PROJECT_ID || "wpialtewgumrssopqyfb";

const rawArgs = process.argv.slice(2);
const useGlobalCli = rawArgs.includes("--cli");
const dryCheck = rawArgs.includes("--dry-check");
const debug = rawArgs.includes("--debug");
const requested = rawArgs.filter(
  (arg) => arg !== "--cli" && arg !== "--dry-check" && arg !== "--debug",
);

const available = readdirSync(functionsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
  .map((entry) => entry.name)
  .sort();

const targets = requested.length ? requested : available;
const unknown = targets.filter((name) => !available.includes(name));
if (unknown.length) {
  console.error(`Unknown Edge Function(s): ${unknown.join(", ")}`);
  process.exit(1);
}

// Supabase CLI 3.x resolves <workdir>/supabase/functions and <workdir>/supabase/config.toml.
// Stage a temporary supabase/ layout from camflea-supabase/ so the repo layout stays intact.
const stageRoot = mkdtempSync(join(tmpdir(), "camflea-supabase-"));
try {
  const stagedSupabase = join(stageRoot, "supabase");
  mkdirSync(stagedSupabase, { recursive: true });
  cpSync(resolve(sourceDir, "config.toml"), join(stagedSupabase, "config.toml"));
  cpSync(functionsRoot, join(stagedSupabase, "functions"), { recursive: true });

  const args = [
    "functions",
    "deploy",
    ...targets,
    "--workdir",
    stageRoot,
    `--remote=${projectRef}`,
    "--use-api",
    "--no-verify-jwt",
    "--jobs",
    "4",
    ...(debug ? ["--debug"] : []),
    ...(dryCheck ? [] : ["--yes"]),
  ];

  const npxCli = resolve(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");
  const useNodeNpx = !useGlobalCli && existsSync(npxCli);
  const command = useGlobalCli ? "supabase" : useNodeNpx ? process.execPath : "npx";
  const commandArgs = useGlobalCli
    ? args
    : useNodeNpx
      ? [npxCli, "--yes", "supabase@latest", ...args]
      : ["--yes", "supabase@latest", ...args];

  console.log(`Deploying ${targets.length} Edge Function(s): ${targets.join(", ")}`);
  const result = spawnSync(command, commandArgs, {
    cwd: stageRoot,
    stdio: "inherit",
  });

  process.exitCode = result.status ?? 1;
} finally {
  rmSync(stageRoot, { recursive: true, force: true });
}
