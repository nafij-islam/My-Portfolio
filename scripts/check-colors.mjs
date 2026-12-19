import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const SCAN_ROOTS = [
  path.join(ROOT, "src", "components"),
  path.join(ROOT, "src", "app"),
  path.join(ROOT, "src", "store"),
  path.join(ROOT, "src", "hooks"),
  path.join(ROOT, "src", "lib"),
  path.join(ROOT, "tailwind.config.ts"),
];

const IGNORE_PREFIXES = [
  path.join(ROOT, "src", "app", "api"),
  path.join(ROOT, "src", "app", "globals.css"),
  path.join(ROOT, "src", "lib", "voice-"),
  path.join(ROOT, "src", "components", "os", "weather-theme.ts"),
];

const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".css"]);

const RULES = [
  {
    name: "Forbidden Tailwind palette color",
    regex:
      /\b(?:text|bg|border|ring|from|via|to|fill|stroke|shadow|decoration|divide|outline|accent|caret)-(?:cyan|teal|emerald|violet|sky|blue|purple|fuchsia|green|amber|rose|pink|indigo|slate|neutral|red|orange|yellow|lime)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/g,
  },
  {
    name: "Forbidden gradient utility",
    regex: /(?<![-\w])(?:bg-gradient-[a-z-]+|(?:from|via|to)-[a-z0-9/[\]-]+)\b/g,
  },
  {
    name: "Raw hex color literal",
    regex: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g,
  },
  {
    name: "Raw rgb/rgba/hsl color literal",
    regex: /\b(?:rgb|rgba|hsl|hsla)\s*\(/g,
  },
];

function walk(entryPath, out) {
  if (!fs.existsSync(entryPath)) return;
  if (IGNORE_PREFIXES.some((prefix) => entryPath.startsWith(prefix))) return;

  const stat = fs.statSync(entryPath);
  if (stat.isFile()) {
    if (EXTENSIONS.has(path.extname(entryPath))) {
      out.push(entryPath);
    }
    return;
  }

  for (const child of fs.readdirSync(entryPath)) {
    walk(path.join(entryPath, child), out);
  }
}

const files = [];
for (const root of SCAN_ROOTS) {
  walk(root, files);
}

const violations = [];

for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);

  lines.forEach((line, index) => {
    // Allow JSX/TS URL fragment hashes like href="/#services" or "#projects"
    const scrubbed = line.replace(/(?:href|to|id)\s*=\s*["'][^"']*#[a-zA-Z0-9_-]+["']/g, "");
    for (const rule of RULES) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(scrubbed)) !== null) {
        // Ignore Tailwind "to-" inside ordinary English strings? Only flag tailwind class contexts or actual match inside class strings/css.
        if (
          rule.name === "Forbidden gradient utility" &&
          match[0].startsWith("to-") &&
          !/className|class:|tw|\b(?:from-|via-|bg-gradient-)/.test(scrubbed) &&
          !/^to-(?:transparent|black|white|primary|accent|cyan|teal|emerald|violet|sky|blue|purple|fuchsia|green|amber|rose|pink|indigo|slate|neutral|red|orange|yellow|background|foreground|card)/.test(
            match[0]
          )
        ) {
          continue;
        }
        violations.push({
          file: rel,
          line: index + 1,
          rule: rule.name,
          match: match[0],
        });
      }
    }
  });
}

if (violations.length > 0) {
  console.error(`\n[check:colors] Found ${violations.length} forbidden color/gradient reference(s):\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}  [${v.rule}]  ${v.match}`);
  }
  console.error("\nReplace raw colors and gradient/palette classes with CSS variables from src/app/globals.css.\n");
  process.exit(1);
}

console.log(`[check:colors] Passed (${files.length} files scanned, 0 violations).`);
