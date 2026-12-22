import { build } from "vite";
import { JSDOM } from "jsdom";
import { readFile, writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_PRERENDER_PAGES = 100;
const output = resolve("dist");
const sitemap = await readFile(join(output, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]));
if (!urls.length || urls.length > MAX_PRERENDER_PAGES) throw new Error("Invalid prerender page count");
if (urls.some(url => url.origin !== "https://resume.komal-singh.com")) throw new Error("Unexpected sitemap origin");
// Keep the temporary server-rendering bundle near node_modules for dependency resolution.
const bundle = await mkdtemp(resolve(".prerender-"));
try {
  await build({ build: { ssr: "scripts/render-pages.tsx", outDir: bundle, emptyOutDir: true, minify: false } });
  const { renderPage } = await import(pathToFileURL(join(bundle, "render-pages.js")));
  const template = await readFile(join(output, "index.html"), "utf8");
  for (const url of urls) {
    const path = url.pathname.replace(/\/$/, "") || "/";
    const { html, metadata } = renderPage(path);
    const dom = new JSDOM(template);
    const document = dom.window.document;
    document.title = metadata.title;
    const tags = {
      'meta[name="description"]': metadata.description,
      'meta[property="og:title"]': metadata.title,
      'meta[property="og:description"]': metadata.description,
      'meta[property="og:url"]': url.href,
      'meta[property="og:type"]': metadata.type || "website",
      'meta[name="twitter:title"]': metadata.title,
      'meta[name="twitter:description"]': metadata.description,
    };
    for (const [selector, content] of Object.entries(tags)) document.querySelector(selector).setAttribute("content", content);
    document.querySelector('link[rel="canonical"]').setAttribute("href", url.href);
    document.querySelectorAll('script[type="application/ld+json"]').forEach(element => element.remove());
    if (metadata.schema) {
      const script = document.createElement("script");
      script.id = "page-structured-data";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(metadata.schema).replace(/</g, "\\u003c");
      document.head.append(script);
    }
    const root = document.getElementById("root");
    root.innerHTML = html;
    // Animation starting states must not hide the static page before React mounts.
    root.querySelectorAll("[style]").forEach(element => {
      if (element.style.opacity === "0") element.style.opacity = "1";
      element.style.removeProperty("transform");
    });
    root.querySelectorAll(".opacity-0").forEach(element => {
      element.classList.replace("opacity-0", "opacity-100");
    });
    if (root.querySelectorAll("h1").length !== 1 || root.textContent.trim().length < 200) throw new Error(`Incomplete page: ${path}`);
    const folder = path === "/" ? output : join(output, path.slice(1));
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "index.html"), dom.serialize());
    dom.window.close();
    console.log(`Prerendered ${path}`);
  }
} finally {
  await rm(bundle, { recursive: true, force: true });
}