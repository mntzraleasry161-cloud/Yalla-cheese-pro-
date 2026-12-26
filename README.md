# Yalla Chess Pro

`index.html` هي اللعبة كاملة، وتعمل كما هي.

## منطق TypeScript

| الملف | محتواه |
|---|---|
| `src/logic/ai.ts` | ذكاء الكمبيوتر |
| `src/logic/levels.ts` | الخبرة والمستويات |
| `src/logic/magic-rules.ts` | قواعد الترقية في النمط السحري |
| `src/logic/magic-state.ts` | حالة النمط السحري وجدول النجوم |
| `src/logic/promotion.ts` | التحقق من الترقية السحرية وتطبيقها |
| `src/logic/league.ts` | بطولة الدوري ومكافآت الموسم |
| `src/logic/stats.ts` | إحصاءات المباريات والإنجازات والمهام اليومية |
| `src/logic/rewards.ts` | استلام الهدية اليومية والإنجازات والمهام |
| `src/logic/royal.ts` | عجلة الحظ والطريق الملكي وسلسلة الانتصارات |
| `src/logic/season.ts` | الموسم الشهري |
| `src/logic/turns.ts` | التراجع عن النقلة وحركة النجمة الزرقاء |

بعد تعديل أي ملف منها:

```
npm install
npm run build
```

أمر البناء يفحص الأنواع ثم يحدّث الكتلة `yc-logic` داخل `index.html`. لا تعدّل تلك الكتلة يدوياً.

## الأنماط (SCSS)

كل كتلة `<style data-scss="اسم">` في `index.html` مصدرها `src/styles/اسم.scss`. عدّل ملف SCSS ثم شغّل `npm run build`، ولا تعدّل الكتلة داخل `index.html`.
