import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

register("./alias-hook.mjs", pathToFileURL(path.resolve(process.cwd(), "scripts") + "/").href);
console.log("alias registered");
