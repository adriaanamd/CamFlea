import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(
  fileURLToPath(new URL("..", import.meta.url)),
  "camflea-frontend",
  "src",
);
const limit = 700;

function check(directory) {
  let valid = true;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!check(file)) valid = false;
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      if (lines.at(-1) === "") lines.pop();
      if (lines.length > limit) {
        console.error(
          `${relative(root, file)}: ${lines.length} lines (maximum ${limit})`,
        );
        valid = false;
      }
    }
  }
  return valid;
}

if (!check(root)) process.exitCode = 1;
