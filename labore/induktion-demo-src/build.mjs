// Baut src/app.js mit three.js zu einem Skript und setzt es in template.html ein -> ../induktion_demo.html
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const r = await build({ entryPoints: ["src/app.js"], bundle: true, minify: true, format: "iife", target: "es2020", write: false, legalComments: "eof" });
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = readFileSync("template.html", "utf8").replace("/*APP*/", () => js);
writeFileSync("../induktion_demo.html", html);
console.log("induktion_demo.html:", (html.length / 1024).toFixed(0), "KB");
