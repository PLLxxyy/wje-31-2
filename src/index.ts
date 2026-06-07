import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import chalk from "chalk";
import {
  collectFiles,
  groupByHash,
  groupBySimilarity,
  computeHash,
} from "./utils";
import { DuplicateGroup, ScanOptions, RemoveOptions, FileInfo } from "./types";

export async function findDuplicates(
  dir: string,
  options: ScanOptions
): Promise<DuplicateGroup[]> {
  const files = collectFiles(dir, options.exts, options.minSize);
  const groups: DuplicateGroup[] = [];

  const hashMap = groupByHash(files);
  for (const [, list] of hashMap) {
    if (list.length > 1) {
      groups.push({
        type: "exact",
        size: list[0].size,
        files: list,
      });
    }
  }

  if (options.similarity) {
    const hashGrouped = new Set<string>();
    for (const [, list] of hashMap) {
      for (const f of list) hashGrouped.add(f.path);
    }
    const remaining = files.filter((f) => !hashGrouped.has(f.path));
    for (const f of remaining) {
      if (!f.hash) {
        f.hash = computeHash(f.path);
      }
    }
    const simGroups = groupBySimilarity(remaining, options.similarityThreshold);
    for (const g of simGroups) {
      groups.push({
        type: "similar",
        size: g[0].size,
        files: g,
      });
    }
  }

  return groups;
}

export async function removeDuplicates(
  dir: string,
  options: RemoveOptions
): Promise<void> {
  const groups = await findDuplicates(dir, {
    exts: options.exts,
    minSize: options.minSize,
    similarity: false,
    similarityThreshold: 1,
  });

  const exactGroups = groups.filter((g) => g.type === "exact");
  if (exactGroups.length === 0) {
    console.log(chalk.green("No exact duplicates to remove."));
    return;
  }

  const toDelete: FileInfo[] = [];
  for (const g of exactGroups) {
    const sorted = sortFiles(g.files, options.keep);
    toDelete.push(...sorted.slice(1));
  }

  if (toDelete.length === 0) {
    console.log(chalk.green("No duplicates to remove."));
    return;
  }

  console.log(chalk.yellow(`Will remove ${toDelete.length} duplicate file(s):`));
  for (const f of toDelete) {
    console.log(`  ${f.path}`);
  }

  if (!options.yes) {
    const ok = await confirm("Proceed? (yes/no) ");
    if (!ok) {
      console.log(chalk.gray("Aborted."));
      return;
    }
  }

  for (const f of toDelete) {
    if (options.trash) {
      const trashDir = path.join(process.cwd(), ".trash");
      if (!fs.existsSync(trashDir)) {
        fs.mkdirSync(trashDir, { recursive: true });
      }
      const dest = path.join(trashDir, path.basename(f.path));
      fs.renameSync(f.path, dest);
      console.log(chalk.gray(`Moved to trash: ${f.path}`));
    } else {
      fs.unlinkSync(f.path);
      console.log(chalk.red(`Deleted: ${f.path}`));
    }
  }

  console.log(chalk.green("Done."));
}

function sortFiles(
  files: FileInfo[],
  strategy: RemoveOptions["keep"]
): FileInfo[] {
  const copy = [...files];
  switch (strategy) {
    case "oldest":
      return copy.sort((a, b) => a.mtime - b.mtime);
    case "newest":
      return copy.sort((a, b) => b.mtime - a.mtime);
    case "shortest":
      return copy.sort((a, b) => a.path.length - b.path.length);
    case "longest":
      return copy.sort((a, b) => b.path.length - a.path.length);
    default:
      return copy;
  }
}

function confirm(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase() === "yes");
    });
  });
}
