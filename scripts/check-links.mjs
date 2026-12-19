import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TARGET_FILES = [
  path.join(ROOT, "src", "data", "profile.ts"),
  path.join(ROOT, "src", "data", "projects.ts"),
];

const URL_REGEX = /https?:\/\/[^\s"'`),>]+/g;

function extractUrls() {
  const found = new Map();
  for (const filePath of TARGET_FILES) {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
    const content = fs.readFileSync(filePath, "utf8");
    const matches = content.match(URL_REGEX) ?? [];
    for (const url of matches) {
      if (!found.has(url)) {
        found.set(url, new Set());
      }
      found.get(url).add(rel);
    }
  }
  return Array.from(found.entries()).map(([url, sources]) => ({
    url,
    sources: Array.from(sources),
  }));
}

async function checkUrl(url) {
  const headers = {
    "User-Agent": "nafij-portfolio-link-check/1.0 (+https://www.nafij.com)",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  };

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      headers,
      signal: AbortSignal.timeout(10000),
    });

    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: "GET",
        redirect: "manual",
        headers,
        signal: AbortSignal.timeout(10000),
      });
    }

    const isLinkedInBotShield =
      res.status === 999 &&
      new URL(url).hostname.endsWith("linkedin.com");
    const ok = (res.status >= 200 && res.status < 400) || isLinkedInBotShield;
    return {
      url,
      status: res.status,
      location: res.headers.get("location"),
      ok,
      note: isLinkedInBotShield ? "LinkedIn HTTP 999 bot shield (non-404)" : null,
    };
  } catch (err) {
    return {
      url,
      status: 0,
      location: null,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

const entries = extractUrls();
console.log(`[check:links] Checking ${entries.length} external URL(s) from profile.ts & projects.ts...\n`);

const results = [];
for (const entry of entries) {
  const res = await checkUrl(entry.url);
  results.push({ ...entry, ...res });
  const badge = res.ok ? "OK " : "FAIL";
  const redir = res.location ? ` -> ${res.location}` : "";
  const errNote = res.error ? ` (${res.error})` : res.note ? ` [${res.note}]` : "";
  console.log(
    `  [${badge}] ${String(res.status).padStart(3, " ")}  ${entry.url}${redir}${errNote}  (${entry.sources.join(", ")})`
  );
}

const failures = results.filter((r) => !r.ok);
console.log(
  `\n[check:links] Summary: ${results.length - failures.length}/${results.length} returned 2xx/3xx.`
);

if (failures.length > 0) {
  console.error(`[check:links] ${failures.length} link(s) did not return 2xx/3xx.`);
  process.exit(1);
}
