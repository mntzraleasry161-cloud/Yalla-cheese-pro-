// يترجم src/logic ويضع الناتج داخل index.html بين علامتي البداية والنهاية
import { readFileSync, writeFileSync } from "node:fs";
import { Script } from "node:vm";
import { build } from "esbuild";

const BEGIN = "<!-- yc-logic:begin (مولَّد من src/logic — لا تعدله يدوياً) -->";
const END = "<!-- yc-logic:end -->";

const { outputFiles } = await build({
  entryPoints: ["src/logic/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "YCLogic",
  target: "es2020",
  charset: "utf8",
  write: false,
});

const html = readFileSync("index.html", "utf8");
const start = html.indexOf(BEGIN);
const end = html.indexOf(END);
if (start < 0 || end < start) throw new Error("علامات yc-logic غير موجودة في index.html");

const block = `${BEGIN}\n<script id="yc-logic">\n${outputFiles[0].text}</script>\n`;
const result = html.slice(0, start) + block + html.slice(end);

// فحص صياغة كل سكربت عادي قبل الحفظ
for (const [, attrs, code] of result.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/\b(src|type)=/.test(attrs) || !code.trim()) continue;
  new Script(code, { filename: `index.html <script${attrs}>` });
}
writeFileSync("index.html", result);
console.log("index.html updated");
