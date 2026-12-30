import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const origin = process.argv[2] ?? "https://chemistry-note.seeridia.top";
const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

async function get(path, status = 200, contentType) {
  const url = new URL(path, origin);
  const response = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status !== status)
    throw new Error(`${url.pathname} returned HTTP ${response.status}, expected ${status}`);
  if (contentType && !response.headers.get("content-type")?.includes(contentType))
    throw new Error(`${url.pathname} did not return ${contentType}`);
  return response;
}

try {
  const build = JSON.parse(readFileSync(".vitepress/dist/hashmap.json", "utf8"));
  const live = await get("/hashmap.json", 200, "application/json");
  if (!isDeepStrictEqual(await live.json(), build))
    throw new Error("The public site is still serving a different build");

  const path = execFileSync("git", ["ls-tree", "-rz", "--name-only", revision], {
    encoding: "utf8",
  })
    .split("\0")
    .find((file) => /^\d{2} [^/]+\/\d{2} [^/]+\.md$/.test(file));
  if (!path) throw new Error("No chapter article found in the release");
  await get("/", 200, "text/html");
  const articlePath =
    "/" + path.replace(/\.md$/, ".html").split("/").map(encodeURIComponent).join("/");
  await get(articlePath, 200, "text/html");

  // Regression guard: the previous submission and account APIs must no longer be proxied.
  for (const retiredPath of [
    "/api/editor/source?" + new URLSearchParams({ path, revision }),
    "/api/editor/submissions",
    "/api/account/session",
    "/api/account/login",
    "/api/account/oidc/callback",
    "/api/account/profile",
    "/api/account/submissions",
    "/api/account/logout",
    "/api/public/editor-contributors",
    "/u/00000000-0000-0000-0000-000000000000",
  ]) {
    await get(retiredPath, 404);
  }

  console.log(`Verified deployed reading site for ${revision}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
