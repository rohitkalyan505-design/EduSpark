import { pathToFileURL } from "node:url";
import path from "node:path";

const SRC_ROOT = path.resolve(process.cwd(), "src");

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const rel = specifier.slice(2);
    const abs = path.resolve(SRC_ROOT, rel + ".js");
    return { url: pathToFileURL(abs).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
