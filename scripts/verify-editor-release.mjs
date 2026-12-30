import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const origin = process.argv[2];
if (
  !origin ||
  ["chemistry-note.seeridia.top", "cn.seeridia.top"].includes(new URL(origin).hostname)
) {
  throw new Error("Specify the isolated test site origin, not the production site");
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const revision = git("rev-parse", "HEAD").trim();

async function json(path, status = 200) {
  const url = new URL(path, origin);
  const response = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status !== status)
    throw new Error(`${url.pathname} returned HTTP ${response.status}`);
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error(`${url.pathname} did not return JSON`);
  return response.json();
}

try {
  const build = JSON.parse(readFileSync(".vitepress/dist/hashmap.json", "utf8"));
  if (!isDeepStrictEqual(await json("/hashmap.json"), build))
    throw new Error("The public site is still serving a different build");

  const path = git("ls-tree", "-rz", "--name-only", revision)
    .split("\0")
    .find((file) => /^\d{2} [^/]+\/\d{2} [^/]+\.md$/.test(file));
  if (!path) throw new Error("No chapter article found in the release");
  const source = await json("/api/editor/source?" + new URLSearchParams({ path, revision }));
  const object = revision + ":" + path;
  if (
    source.path !== path ||
    source.baseCommit !== revision ||
    source.baseBlob !== git("rev-parse", object).trim() ||
    source.markdown !== git("cat-file", "blob", object)
  )
    throw new Error("The editor source differs from the article in the release commit");
  if (
    source.requiresAccount !== true ||
    source.requiresContributor !== true ||
    source.draftOnly === true
  )
    throw new Error(
      "The production editor must accept account-based submissions with contributor credits",
    );

  await json("/api/account/session", 401);
  const credits = await json("/api/public/editor-contributors?" + new URLSearchParams({ path }));
  if (!Array.isArray(credits.contributors)) throw new Error("Invalid public contributor response");
  console.log(`Verified deployed assets, Git source and community routes for ${revision}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
