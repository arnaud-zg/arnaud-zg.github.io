import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Every file under a folder, in a fixed order, past `node_modules`, dot folders and `skip`. */
export const walk = (dir: string, skip: readonly string[] = []): string[] => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name !== "node_modules" && !name.startsWith(".") && !skip.includes(name))
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path, skip) : [path];
    });
};

export const read = (path: string): string => readFileSync(path, "utf8");
