#!/usr/bin/env node

import { program } from "commander";
import chalk from "chalk";
import { findDuplicates, removeDuplicates } from "../src/index";

program
  .name("pdd-177")
  .description("Duplicate file finder with hash and similarity detection")
  .version("1.0.0");

program
  .command("scan")
  .description("Scan directory for duplicate files")
  .argument("[dir]", "Target directory", ".")
  .option("-e, --exts <extensions>", "Comma-separated extensions to include")
  .option("-m, --min-size <bytes>", "Minimum file size in bytes", "0")
  .option("--similarity", "Also find similar filenames", false)
  .option("-s, --similarity-threshold <number>", "Similarity threshold (0-1)", "0.85")
  .action(async (dir: string, options) => {
    try {
      const exts = options.exts
        ? options.exts.split(",").map((s: string) => s.trim().toLowerCase())
        : undefined;
      const minSize = parseInt(options.minSize, 10);
      const threshold = parseFloat(options.similarityThreshold);
      const groups = await findDuplicates(dir, {
        exts,
        minSize,
        similarity: !!options.similarity,
        similarityThreshold: threshold,
      });
      console.log(formatGroups(groups));
    } catch (err) {
      console.error(chalk.red("Error:"), err);
      process.exit(1);
    }
  });

program
  .command("remove")
  .description("Remove duplicate files (interactive)")
  .argument("[dir]", "Target directory", ".")
  .option("-e, --exts <extensions>", "Comma-separated extensions to include")
  .option("-m, --min-size <bytes>", "Minimum file size in bytes", "0")
  .option("--keep <strategy>", "Keep strategy: oldest|newest|shortest|longest", "oldest")
  .option("--trash", "Move to trash instead of deleting", false)
  .option("-y, --yes", "Skip confirmation", false)
  .action(async (dir: string, options) => {
    try {
      const exts = options.exts
        ? options.exts.split(",").map((s: string) => s.trim().toLowerCase())
        : undefined;
      const minSize = parseInt(options.minSize, 10);
      await removeDuplicates(dir, {
        exts,
        minSize,
        keep: options.keep,
        trash: !!options.trash,
        yes: !!options.yes,
      });
    } catch (err) {
      console.error(chalk.red("Error:"), err);
      process.exit(1);
    }
  });

program.parse();

function formatGroups(groups: import("../src/types").DuplicateGroup[]): string {
  if (groups.length === 0) return chalk.green("No duplicates found.");
  let out = "\n" + chalk.bold.cyan(`Found ${groups.length} duplicate group(s)\n`);
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    out += chalk.bold(`\nGroup ${i + 1} — ${g.type} — ${g.size} bytes\n`);
    for (const f of g.files) {
      out += `  ${f.path}  ${chalk.gray("(" + new Date(f.mtime).toISOString() + ")")}\n`;
    }
  }
  return out;
}
