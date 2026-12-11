// Sprint 1 release gates over the built site (phase-1 judge ruling, "merge gates" and kill list).
// Run after `astro build`:  node scripts/check-release.mjs dist
//
// Always enforced (CI on every pull request, and deploy):
//   - no workflow sets ZASTATS_NONCOMMERCIAL to "1" (Ookla speed tests are CC BY-NC-SA: off);
//   - no "is it safe" in any <title> or <h1>, nor in the agents page headline;
//   - no GDELT protests, no Ookla credit, no R249 / Pro plan / "coming soon" branded links;
//   - the home page carries no national map (it lives at /map/), and /analysis/ is in no navigation;
//   - the finder has no "All of South Africa" option and the rankings no national lowest-crime list;
//   - Mmametlake shows no "Peak 1 379"; Honeydew no fall measured from before Cosmo City opened;
//     Bramley's report no "clinics close at hand"; every partial-year change names both windows;
//   - no "from ;" and no "up 0%" / "down 0%" sentence on any page.
//   - no ".invalid" address anywhere in the built site (there is no placeholder inbox any more);
//   - collection only with a named party: if any page carries a sign-up box (data-signup), or the
//     environment sets PUBLIC_SIGNUP_URL / PUBLIC_SIGNUP_EMAIL, the privacy page must name the
//     responsible party (PUBLIC_RESPONSIBLE_PARTY and _CONTACT) and list each list's purpose.
//     With no sign-up target the site collects nothing, so it releases without an owner.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "dist";
const workflows = join(process.cwd(), "..", ".github", "workflows");
const fails = [];
const fail = (m) => fails.push(m);

const read = (rel) => {
  const p = join(root, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : null;
};
const text = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/[  ]/g, " ")
    .replace(/\s+/g, " ");

// ---- workflows: Ookla off everywhere --------------------------------------------------------------
if (existsSync(workflows)) {
  for (const f of readdirSync(workflows)) {
    const y = readFileSync(join(workflows, f), "utf8");
    if (/ZASTATS_NONCOMMERCIAL\s*:\s*["']?(1|true|yes)["']?/i.test(y))
      fail(`${f}: sets ZASTATS_NONCOMMERCIAL to on (Ookla speed tests are non-commercial only)`);
  }
}

// ---- every page ------------------------------------------------------------------------------------
let pages = 0;
let invalid = 0;
let signups = 0;
function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".html")) check(p, readFileSync(p, "utf8"));
  }
}
function check(p, html) {
  pages++;
  const title = /<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? "";
  if (/is it safe/i.test(title)) fail(`${p}: <title> asks "is it safe": ${title}`);
  for (const m of html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g))
    if (/is it safe/i.test(text(m[1]))) fail(`${p}: <h1> asks "is it safe"`);
  const body = text(html);
  if (/\bGDELT\b|Protests in the news|protest days?\b/i.test(body))
    fail(`${p}: GDELT protests are still shown`);
  if (/\bOokla\b|Speedtest/i.test(body) && /\/report\//.test(p)) fail(`${p}: the report credits Ookla`);
  if (/R249|Pro waitlist|Pro plan|coming soon/i.test(body)) fail(`${p}: R249 / Pro / "coming soon" wording`);
  if (/\bfrom ;|\b(up|down) 0%/.test(body)) fail(`${p}: a broken change sentence ("from ;" or "down 0%")`);
  if (/\.invalid\b/.test(html)) invalid++;
  if (/data-signup=/.test(html)) signups++;
}
if (!existsSync(root)) {
  console.error(`check-release: no built site at ${root}`);
  process.exit(1);
}
walk(root);
if (invalid) fail(`${invalid} pages carry a ".invalid" address (a placeholder that reaches no one)`);

// ---- particular pages --------------------------------------------------------------------------------
const home = read("index.html") ?? "";
if (/zmap-explore/.test(home))
  fail("index.html: the national map is still on the home page (it belongs on /map/)");
if (!read("map/index.html")) fail("map/index.html: the national map page is missing");
for (const m of home.matchAll(/<nav[\s\S]*?<\/nav>/g))
  if (/analysis\//.test(m[0])) fail("index.html: /analysis/ is linked from a navigation bar");

const agents = read("agents/index.html") ?? "";
if (/is it safe/i.test(text(agents))) fail('agents/index.html: still says "is it safe"');

const finder = read("finder/index.html") ?? "";
if (/value="all"|All of South Africa/.test(finder))
  fail('finder: the "All of South Africa" option is still offered');
const rankings = read("rankings/index.html") ?? "";
if (/All of South Africa/.test(rankings))
  fail("rankings: the national lowest-crime lists are still published");

const mm =
  text(read("area/mmametlake/index.html") ?? "") + text(read("area/mmametlake/report/index.html") ?? "");
if (/Peak:? [^.]{0,30}1 ?379/.test(mm)) fail('mmametlake: still shows "Peak 1 379"');

const hd = text(read("area/honeydew/index.html") ?? "");
if (/fell about [\d,]+% a year from 2016\/17|Improving: fell/.test(hd))
  fail("honeydew: still shows a fall measured from before Cosmo City opened");

const bramley = text(read("area/bramley/report/index.html") ?? "");
if (/Clinics, shops and transport stops are close at hand/.test(bramley))
  fail('bramley report: "clinics close at hand" beside no mapped clinics');
for (const id of ["bramley", "sea-point", "sandton"]) {
  const r = read(`area/${id}/report/index.html`);
  if (r && (/, change<\/th>/.test(r) || !/<th class="r">[^<]*\d{4} vs [^<]*\d{4}\s*<\/th>/.test(r)))
    fail(`${id} report: a partial-year change column without its comparison window`);
}

const privacy = read("privacy/index.html") ?? "";
const envTarget = Boolean(process.env.PUBLIC_SIGNUP_URL?.trim() || process.env.PUBLIC_SIGNUP_EMAIL?.trim());
const named = /data-responsible-party(?!-)/.test(privacy);
if ((signups || envTarget) && !named)
  fail(
    `sign-up is on (${signups} pages with a sign-up box${envTarget ? ", a target in the environment" : ""}) but the privacy page names no responsible party (set PUBLIC_RESPONSIBLE_PARTY and PUBLIC_RESPONSIBLE_CONTACT)`,
  );
if (signups && !/data-lists/.test(privacy))
  fail("privacy/index.html: sign-up is on but the lists' purposes are missing");
if (!signups && /data-lists/.test(privacy))
  fail("privacy/index.html: lists email purposes but no page collects email");

if (fails.length) {
  console.error(
    `check-release: ${fails.length} failures in ${pages} pages:\n${fails.slice(0, 40).join("\n")}`,
  );
  process.exit(1);
}
console.log(
  `check-release: ${pages} pages pass; sign-up ${signups ? `on (${signups} pages), responsible party named` : "off: no page collects email"}`,
);
