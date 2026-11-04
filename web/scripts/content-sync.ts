import { fileURLToPath } from "node:url";
import { syncContent } from "../lib/content/sync.ts";

const args = process.argv.slice(2);
if (args.some((argument) => argument !== "--check")) {
  console.error("사용법: node scripts/content-sync.ts [--check]");
  process.exitCode = 1;
} else {
  try {
    const result = await syncContent({
      sourceRoot: fileURLToPath(
        new URL("../../research/out/", import.meta.url),
      ),
      contentRoot: fileURLToPath(new URL("../content/", import.meta.url)),
      catalogRoot: fileURLToPath(new URL("../lib/content/", import.meta.url)),
      checkOnly: args.includes("--check"),
    });
    console.info(JSON.stringify({ status: "validated", ...result }, null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
