import assert from "node:assert/strict";
import test from "node:test";

import { installWalineAvatarFallback } from "../.vitepress/theme/components/waline/avatarFallback.ts";

const baseURI = "https://chemistry-note.example/article.html";
const defaultAvatar = "https://chemistry-note.example/images/default-avatar.svg";
const selector =
  "[data-waline] .wl-user > img.wl-user-avatar, [data-waline] .wl-avatar > .wl-login-nick > img";

class FakeImage {
  changes = 0;
  private source: string;
  public complete: boolean;
  public naturalWidth: number;
  private isWalineAvatar: boolean;

  constructor(source: string, complete: boolean, naturalWidth: number, isWalineAvatar = true) {
    this.source = source;
    this.complete = complete;
    this.naturalWidth = naturalWidth;
    this.isWalineAvatar = isWalineAvatar;
  }
  get src() {
    return this.source;
  }
  set src(value: string) {
    this.changes++;
    this.source = value;
  }
  matches(value: string) {
    assert.equal(value, selector);
    return this.isWalineAvatar;
  }
}

function createDocument(images: FakeImage[]) {
  let listener: ((event: Event) => void) | undefined;
  const doc = {
    baseURI,
    defaultView: { HTMLImageElement: FakeImage },
    querySelectorAll(value: string) {
      assert.equal(value, selector);
      return images.filter((image) => image.matches(value));
    },
    addEventListener(type: string, callback: (event: Event) => void, capture: boolean) {
      assert.equal(type, "error");
      assert.equal(capture, true);
      listener = callback;
    },
    removeEventListener(type: string, callback: (event: Event) => void, capture: boolean) {
      assert.equal(type, "error");
      assert.equal(capture, true);
      assert.equal(callback, listener);
      listener = undefined;
    },
  } as unknown as Document;
  return {
    doc,
    fail: (target: FakeImage | object) => {
      listener?.({ target } as unknown as Event);
    },
  };
}

await test("only failed Waline avatar images fall back, including already-failed and newly added images", () => {
  const working = new FakeImage("https://avatar.example/good.png", true, 40);
  const initiallyBroken = new FakeImage("https://avatar.example/broken.png", true, 0);
  const loading = new FakeImage("https://avatar.example/loading.png", false, 0);
  const contentImage = new FakeImage("https://avatar.example/comment-image.png", true, 0, false);
  const { doc, fail } = createDocument([working, initiallyBroken, loading, contentImage]);

  const dispose = installWalineAvatarFallback(doc, "/images/default-avatar.svg");
  assert.equal(working.src, "https://avatar.example/good.png");
  assert.equal(initiallyBroken.src, defaultAvatar);
  assert.equal(loading.src, "https://avatar.example/loading.png");
  assert.equal(contentImage.src, "https://avatar.example/comment-image.png");

  const newAvatar = new FakeImage("https://avatar.example/new.png", true, 0);
  fail(newAvatar);
  fail(loading);
  fail(contentImage);
  fail({ notAnImage: true });
  assert.equal(newAvatar.src, defaultAvatar);
  assert.equal(loading.src, defaultAvatar);
  assert.equal(contentImage.changes, 0);

  // Even if the fallback itself errors, do not create a retry loop.
  fail(initiallyBroken);
  assert.equal(initiallyBroken.changes, 1);
  dispose();
  const afterUnmount = new FakeImage("https://avatar.example/after.png", true, 0);
  fail(afterUnmount);
  assert.equal(afterUnmount.changes, 0);
});

await test("a document without an image constructor is ignored", () => {
  const dispose = installWalineAvatarFallback(
    { defaultView: null } as Document,
    "/images/default-avatar.svg",
  );
  assert.doesNotThrow(dispose);
});
