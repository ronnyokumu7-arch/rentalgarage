// eslint-plugin-rentalgarage: the app's own lint rules.
// no-raw-palette: Tailwind palette colours (bg-emerald-500, text-rose-600 …) bypass the brand.
// Use the tokens in src/app/globals.css (bg-success-bg, text-danger-text, bg-primary-subtle …),
// and ui/StatusBadge + src/lib/status for status pills.
const PALETTE =
  /(?:^|[\s:!"'`])((?:bg|text|border|ring|ring-offset|from|to|via|fill|stroke|outline|divide|decoration|shadow|accent|caret|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b)/;

const noRawPalette = {
  meta: {
    type: "suggestion",
    docs: { description: "Use brand colour tokens instead of raw Tailwind palette colours." },
    schema: [],
    messages: {
      raw: "Raw palette colour '{{cls}}'. Use a brand token from src/app/globals.css (e.g. bg-success-bg, text-danger-text, bg-primary-subtle), or ui/StatusBadge for a status pill.",
    },
  },
  create(context) {
    const check = (node, text) => {
      if (typeof text !== "string") return;
      const m = PALETTE.exec(text);
      if (m) context.report({ node, messageId: "raw", data: { cls: m[1] } });
    };
    return {
      Literal: (node) => check(node, node.value),
      TemplateElement: (node) => check(node, node.value.raw),
    };
  },
};

module.exports = { rules: { "no-raw-palette": noRawPalette } };
