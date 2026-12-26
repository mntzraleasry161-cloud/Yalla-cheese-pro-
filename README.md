# Yalla Chess Pro

`index.html` هي اللعبة كاملة، وتعمل كما هي.

## منطق TypeScript

| الملف | محتواه |
|---|---|
| `src/logic/ai.ts` | ذكاء الكمبيوتر |
| `src/logic/levels.ts` | الخبرة والمستويات |
| `src/logic/magic-rules.ts` | قواعد الترقية في النمط السحري |

بعد تعديل أي ملف منها:

```
npm install
npm run build
```

أمر البناء يفحص الأنواع ثم يحدّث الكتلة `yc-logic` داخل `index.html`. لا تعدّل تلك الكتلة يدوياً.
