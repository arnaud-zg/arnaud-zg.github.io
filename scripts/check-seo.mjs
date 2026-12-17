// What search engines and shared links need, held on the built pages. Run by `pnpm build`.
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import config from "../apps/portfolio/portfolio.config.ts";

const dist = process.argv[2] ?? "apps/portfolio/dist";
const { url: origin, image } = config.site;
const home = config.sites.find(({ id }) => id === "home").path;
const problems = [];
const read = (file) => readFileSync(join(dist, file), "utf8");
/** The built file an address is served from, if there is one. A build has no base folder. */
const fileOf = (href) => {
  const path = decodeURI(new URL(href, origin).pathname).slice(home.length);
  const file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
  return existsSync(join(dist, file)) ? file : undefined;
};

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`))?.[1];
/** A page, as a search engine reads it. */
const pageOf = (file) => {
  const html = read(file).replace(/<(script|style|template)\b(?![^>]*ld\+json)[\s\S]*?<\/\1>/g, "");
  const tags = (name) => [...html.matchAll(new RegExp(`<${name}\\s[^>]*>`, "g"))].map(([t]) => t);
  const metas = tags("meta");
  const meta = (name) =>
    metas
      .filter((tag) => (attr(tag, "name") ?? attr(tag, "property")) === name)
      .map((tag) => attr(tag, "content") ?? "");
  return {
    file,
    address: `${origin}${home}${file.replace(/index\.html$/, "")}`,
    meta,
    lang: attr(tags("html")[0] ?? "", "lang"),
    title: html.match(/<title>([^<]*)/)?.[1] ?? "",
    canonical: tags("link")
      .filter((tag) => attr(tag, "rel") === "canonical")
      .map((tag) => attr(tag, "href")),
    headings: tags("h1").length + [...html.matchAll(/<h1>/g)].length,
    images: tags("img"),
    links: tags("a").map((tag) => attr(tag, "href") ?? ""),
    noindex: meta("robots").some((content) => content.includes("noindex")),
    data: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      ([, json]) => JSON.parse(json),
    ),
  };
};

const pages = globSync("**/*.html", { cwd: dist }).sort().map(pageOf);
// What search results can show: pages they may index, at the address they count under.
const shown = pages.filter((p) => !p.noindex && p.canonical[0] === p.address);
const addresses = new Set(shown.map((p) => p.address));
const seen = new Map();

for (const page of pages) {
  const say = (why) => problems.push(`/${page.file}: ${why}`);
  const internal = page.links.filter((href) => /^\/(?!\/)/.test(href) && !/["&]quot/.test(href));
  for (const href of new Set(internal)) if (!fileOf(href)) say(`links to ${href}, not built`);
  if (page.noindex) continue;
  // A preview sits on the same origin as the real site, and must not compete with it.
  if (home !== "/") say("a preview page must be noindex");
  if (page.canonical.length !== 1) say(`${page.canonical.length} canonical addresses, not 1`);
  else if (!addresses.has(page.canonical[0])) say(`counts under ${page.canonical[0]}, not shown`);
}

for (const page of shown) {
  const say = (why) => problems.push(`/${page.file}: ${why}`);
  const [description = ""] = page.meta("description");
  if (!page.lang) say("no lang");
  if (page.headings !== 1) say(`${page.headings} h1, not 1`);
  if (!page.title) say("no title");
  if (description.length < 30) say(`description too short: "${description}"`);
  for (const [kind, text] of Object.entries({ title: page.title, description })) {
    const other = seen.get(`${kind}:${text}`);
    if (other) say(`same ${kind} as /${other}`);
    seen.set(`${kind}:${text}`, page.file);
  }
  for (const tag of page.images)
    if (!/\salt(=|\s|>)/.test(tag)) say(`image without alt: ${tag.slice(0, 80)}`);
  for (const name of ["og:title", "og:description", "og:site_name", "og:image:alt"])
    if (!page.meta(name)[0]) say(`no ${name}`);
  if (page.meta("og:url")[0] !== page.address) say("og:url is not its address");
  if (page.meta("twitter:card")[0] !== "summary_large_image") say("no large twitter:card");
  const [picture] = page.meta("og:image");
  if (!picture?.startsWith(origin) || !fileOf(picture)) say(`og:image not built: ${picture}`);
}

// Width and height of a JPEG, from its frame header.
const sizeOf = (file) => {
  const bytes = readFileSync(join(dist, file));
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2))
    if ([0xc0, 0xc1, 0xc2].includes(bytes[at + 1]))
      return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5), bytes };
  return { width: 0, height: 0, bytes };
};
const picture = fileOf(image.path);
if (!picture) problems.push(`${image.path}: not built`);
else {
  const { width, height, bytes } = sizeOf(picture);
  if (width !== image.width || height !== image.height)
    problems.push(`${image.path}: ${width}x${height}, not ${image.width}x${image.height}`);
  if (bytes.length > 300_000) problems.push(`${image.path}: over 300 KB`);
}

// robots.txt names every sitemap; together they list each shown page, and nothing else.
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)/g)].map(([, loc]) => loc);
const listed = [...read("robots.txt").matchAll(/^Sitemap: (.+)$/gm)]
  .flatMap(([, index]) => {
    const file = fileOf(index);
    if (!file) problems.push(`robots.txt names ${index}, not built`);
    return file ? locs(read(file)) : [];
  })
  .flatMap((sitemap) => locs(read(fileOf(sitemap))));
if (home === "/") {
  for (const loc of listed)
    if (!addresses.has(loc)) problems.push(`sitemap lists ${loc}, not for search results`);
  for (const address of addresses)
    if (!listed.includes(address)) problems.push(`no sitemap lists ${address}`);
}

if (!existsSync(join(dist, "404.html"))) problems.push("no 404.html at the root");
const types = pages
  .find((p) => p.file === "index.html")
  ?.data.flatMap((data) => data["@graph"] ?? [data])
  .map((item) => item["@type"]);
for (const type of ["WebSite", "ProfilePage"])
  if (!types?.includes(type)) problems.push(`/index.html: no ${type} in its structured data`);

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.info(`✓ SEO: ${shown.length} pages for search results, of ${pages.length} built`);
