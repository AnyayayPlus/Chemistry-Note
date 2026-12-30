import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";
import { withInlineEditor } from "vitepress-inline-editor/vitepress";

import type { SiteThemeConfig } from "./shared/theme.ts";

import { loadProjectConfig } from "../scripts/project-config.js";
import { configureImageOptimization } from "./markdown/imageOptimization.ts";
import { htmlToPdfPath, isPdfExportable } from "./shared/page.ts";
import { GITHUB_REPOSITORY, GITHUB_URL, SITE_ORIGIN as siteUrl } from "./shared/site.ts";
import { CONTENT_EXCLUDES, scanContent } from "./siteData/content.ts";
import { contentPlugin } from "./siteData/contentPlugin.ts";
import { buildNavItems } from "./siteData/nav.ts";
import { buildSidebarItems } from "./siteData/sidebar.ts";
import { buildTransformHead } from "./siteData/transformHead.ts";
import mapShortUrl from "./theme/components/shortUrl/mapShortUrl.ts";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const contentRoot = path.resolve(configDir, "..");
const siteName = "Anyayay's Chemistry Note";
const defaultDescription =
  "免费高中化学笔记，覆盖原子结构、有机化学、元素化合物、化学实验等核心板块，适合课堂学习与高考复习。";
const { include, exclude } = loadProjectConfig(contentRoot).export.pdf;
const catalog = scanContent(contentRoot);
const navItems = buildNavItems(catalog);
const sidebarItems = buildSidebarItems(catalog);

const config = defineConfig<SiteThemeConfig>({
  srcExclude: CONTENT_EXCLUDES,
  vite: {
    plugins: [contentPlugin(contentRoot, () => catalog)],
    server: {
      proxy: {
        "/api/editor/": process.env.EDITOR_API_ORIGIN || "http://127.0.0.1:8787",
        "^/(?:api/account/(?:login|oidc/callback|session|profile|submissions|logout)|api/public/editor-contributors|u/[a-f0-9-]{36})(?:\\?|$)":
          process.env.COMMUNITY_ACCOUNT_ORIGIN || "http://127.0.0.1:3000",
      },
    },
  },
  title: siteName,
  description: defaultDescription,
  lang: "zh-CN",
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/images/icon.svg" }],
    ["meta", { name: "author", content: "Seeridia" }],
    [
      "meta",
      {
        name: "keywords",
        content: "高中化学,化学笔记,高考化学,有机化学,化学实验",
      },
    ],
    ["meta", { name: "robots", content: "index, follow, max-image-preview:large" }],
    ["meta", { property: "og:site_name", content: siteName }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:locale", content: "zh_CN" }],
    ["meta", { property: "og:image", content: `${siteUrl}/images/og-image.png` }],
    ["meta", { property: "og:image:width", content: "1200" }],
    ["meta", { property: "og:image:height", content: "630" }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:image", content: `${siteUrl}/images/og-image.png` }],
    ["meta", { name: "twitter:title", content: siteName }],
    ["meta", { name: "twitter:description", content: defaultDescription }],
    [
      "script",
      {},
      `;(() => {
        try {
          const settings = JSON.parse(localStorage.getItem("cc-site-settings") || "{}");
          const root = document.documentElement;
          root.classList.toggle("cc-hide-contributors", settings.contributorsDisplay === "hidden" ||
            (!['compact', 'detailed', 'hidden'].includes(settings.contributorsDisplay) && settings.showContributors === false));
          root.classList.toggle("cc-hide-outline", settings.showOutline === false);
          root.classList.toggle("cc-hide-comments", settings.showComments === false);
          root.classList.toggle("cc-font-serif", settings.fontFamily === "serif");
          root.classList.toggle("cc-reading-lapis", settings.readingTheme === "lapis");
        } catch {}
      })();`,
    ],
    [
      "script",
      {
        defer: "",
        src: "https://umami.seeridia.top/script.js",
        "data-website-id": "6e0dca50-3236-4b50-86f1-39d18cc9fc54",
        "data-performance": "true",
      },
    ],
    [
      "script",
      {
        defer: "",
        src: "https://umami.seeridia.top/recorder.js",
        "data-website-id": "6e0dca50-3236-4b50-86f1-39d18cc9fc54",
        "data-sample-rate": "0.05",
        "data-mask-level": "moderate",
        "data-max-duration": "300000",
      },
    ],
  ],
  themeConfig: {
    pdfExport: { include, exclude },
    logo: "/images/icon.svg",
    siteTitle: "Chemistry Note",
    nav: navItems,
    sidebar: { "/": sidebarItems },
    socialLinks: [{ icon: "github", link: GITHUB_URL }],
    search: {
      provider: "algolia",
      options: {
        appId: "78SSXF876P",
        apiKey: "7d9417f0dc128971ed3eacc5f4fbb2e0",
        indexName: "Chemistry Note",
        askAi: {
          assistantId: "gGugAZCzGHst",
        },
      },
    },
    editLink: {
      pattern: `${GITHUB_URL}/blob/test/page-editor/:path`,
      text: "在 GitHub 上查看此页",
    },
    footer: {
      message: "闽ICP备2025099091号",
      copyright: "Copyright © 2026 Seeridia",
    },
  },
  markdown: {
    math: true,
    config: configureImageOptimization,
  },
  rewrites: {
    "hidePage/shortUrl.md": "s.md",
  },
  transformHead: buildTransformHead(siteUrl, siteName, defaultDescription),
  lastUpdated: true,
  sitemap: {
    hostname: siteUrl,
  },

  buildEnd: async (siteConfig) => {
    const units = catalog.sections.flatMap((section) =>
      section.pages
        .filter((page) => isPdfExportable(page.htmlPath, { include, exclude }))
        .map((page) => ({
          chapter: section.name,
          html: page.htmlPath,
          pdf: htmlToPdfPath(page.htmlPath),
          url: page.publicPath,
          title: page.title,
        })),
    );
    await Promise.all([
      mapShortUrl(siteConfig, catalog),
      writeFile(path.join(siteConfig.outDir, "pdf-catalog.json"), JSON.stringify({ units })),
    ]);
  },
});

export default withInlineEditor(config, {
  repoRoot: contentRoot,
  include: ["[0-9][0-9] */!(index).md"],
  revision: process.env.EDITOR_CONTENT_REVISION,
  staticPreview:
    process.env.WORKERS_CI === "1"
      ? {
          repository: GITHUB_REPOSITORY,
          branch: process.env.WORKERS_CI_BRANCH || "test/page-editor",
        }
      : undefined,
});
