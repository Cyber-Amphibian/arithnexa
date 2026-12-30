// Writes sw-files.js ("./" is index.html): every file the page needs offline, and a version made from their contents.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const files = readdirSync(".", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => `${f.parentPath}/${f.name}`.replace(/^\.\//, ""))
  .filter((f) => /\.(html|js|mjs|css|json|svg|woff2|webmanifest)$/.test(f) && f !== "index.html" && !/^(tests|bridge|docs|\.|node_modules|sw|make-offline|package)/.test(f))
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync(f));
writeFileSync("sw-files.js", `// Written by make-offline-list.mjs. Do not edit.\nself.VERSION = "${hash.digest("hex").slice(0, 12)}";\nself.FILES = ${JSON.stringify(["./", ...files], null, 1)};\n`);
console.log(`${files.length} files kept for offline use`);
