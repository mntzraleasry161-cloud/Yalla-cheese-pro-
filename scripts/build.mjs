// يبني index.html من src/logic (TypeScript) و src/styles (SCSS)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Script } from "node:vm";
import { build } from "esbuild";

const BEGIN = "<!-- yc-logic:begin (مولَّد من src/logic — لا تعدله يدوياً) -->";
const END = "<!-- yc-logic:end -->";
// NO_SASS=1 ينسخ الملفات كما هي، ولا يصلح إلا إذا كانت CSS عادية
const sass = process.env.NO_SASS ? null : await import("sass");

const { outputFiles } = await build({
  entryPoints: ["src/logic/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "YCLogic",
  target: "es2020",
  charset: "utf8",
  write: false,
});

let html = readFileSync("index.html", "utf8");
const start = html.indexOf(BEGIN);
const end = html.indexOf(END);
if (start < 0 || end < start) throw new Error("علامات yc-logic غير موجودة في index.html");
const block = `${BEGIN}\n<script id="yc-logic">\n${outputFiles[0].text}</script>\n`;
html = html.slice(0, start) + block + html.slice(end);

// كل <style data-scss="اسم"> يُملأ من src/styles/اسم.scss
let styles = 0;
html = html.replace(/(<style\b[^>]*\bdata-scss="([\w-]+)"[^>]*>)[\s\S]*?(<\/style>)/g, (_, open, name, close) => {
  const file = `src/styles/${name}.scss`;
  if (!existsSync(file)) throw new Error(`الملف ${file} غير موجود`);
  const css = sass
    ? sass.compileString(readFileSync(file, "utf8"), { charset: false }).css
    : readFileSync(file, "utf8");
  if (/<\/style/i.test(css)) throw new Error(`${file} يحتوي على </style`);
  styles++;
  return open + css + close;
});

// فحص صياغة كل سكربت عادي قبل الحفظ
for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/\b(src|type)=/.test(attrs) || !code.trim()) continue;
  new Script(code, { filename: `index.html <script${attrs}>` });
}
writeFileSync("index.html", html);
console.log(`index.html updated (${styles} style blocks)`);
