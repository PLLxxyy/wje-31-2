export interface FileInfo {
  path: string;
  size: number;
  mtime: number;
  hash?: string;
}

export interface DuplicateGroup {
  type: "exact" | "similar";
  size: number;
  files: FileInfo[];
}

export interface ScanOptions {
  exts?: string[];
  minSize: number;
  similarity: boolean;
  similarityThreshold: number;
  exportJson?: string;
}

export interface RemoveOptions {
  exts?: string[];
  minSize: number;
  keep: "oldest" | "newest" | "shortest" | "longest";
  trash: boolean;
  yes: boolean;
}
