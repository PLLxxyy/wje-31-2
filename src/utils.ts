import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { FileInfo } from "./types";

export const DEFAULT_EXCLUDES = ["node_modules", ".git", ".svn", ".hg", ".DS_Store"];

export function shouldExclude(filePath: string): boolean {
  const parts = filePath.split(path.sep);
  return parts.some((p) => DEFAULT_EXCLUDES.includes(p));
}

export function collectFiles(
  dir: string,
  exts?: string[],
  minSize = 0
): FileInfo[] {
  const results: FileInfo[] = [];
  const entries = fs.readdirSync(dir);
  for (const entry of entries) {
    const full = path.join(dir, entry);
    if (shouldExclude(full)) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectFiles(full, exts, minSize));
    } else if (stat.isFile()) {
      if (stat.size < minSize) continue;
      const ext = path.extname(entry).toLowerCase();
      if (exts && !exts.includes(ext)) continue;
      results.push({
        path: full,
        size: stat.size,
        mtime: stat.mtime.getTime(),
      });
    }
  }
  return results;
}

export function computeHash(filePath: string): string {
  const hash = crypto.createHash("sha256");
  const data = fs.readFileSync(filePath);
  hash.update(data);
  return hash.digest("hex");
}

export function levenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export function similarityScore(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / maxLen;
}

export function groupByHash(files: FileInfo[]): Map<string, FileInfo[]> {
  const map = new Map<string, FileInfo[]>();
  for (const f of files) {
    const hash = computeHash(f.path);
    f.hash = hash;
    const list = map.get(hash) || [];
    list.push(f);
    map.set(hash, list);
  }
  return map;
}

export function groupBySimilarity(
  files: FileInfo[],
  threshold: number
): FileInfo[][] {
  const groups: FileInfo[][] = [];
  const used = new Set<number>();
  for (let i = 0; i < files.length; i++) {
    if (used.has(i)) continue;
    const group = [files[i]];
    used.add(i);
    for (let j = i + 1; j < files.length; j++) {
      if (used.has(j)) continue;
      const nameA = path.basename(files[i].path);
      const nameB = path.basename(files[j].path);
      if (similarityScore(nameA, nameB) >= threshold) {
        group.push(files[j]);
        used.add(j);
      }
    }
    if (group.length > 1) {
      groups.push(group);
    }
  }
  return groups;
}
