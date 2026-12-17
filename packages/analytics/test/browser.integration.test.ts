// A visitor's choice in a real browser's terms: its storage, its privacy signals, its other tabs.
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Status } from "../src/domain/consent.ts";
import { browserSignal } from "../src/adapters/browser.signal.ts";
import { localStorageConsent } from "../src/adapters/local-storage.consent.ts";
import { memoryProvider } from "../src/adapters/memory.provider.ts";
import { createAnalytics } from "../src/application/analytics.ts";

const DAY = 24 * 60 * 60 * 1000;
const KEY = "analytics-choice";
const put = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true });

// One browser: its storage outlives a page, and `say` is the browser telling the page something.
const browser = ({
  blocked = false,
  privacy = {},
}: { blocked?: boolean; privacy?: object } = {}) => {
  const kept = new Map<string, string>();
  let listeners: [string, (event: object) => void][] = [];
  const guard = () => {
    if (blocked) throw new Error("storage is blocked");
  };
  put("localStorage", {
    getItem: (key: string) => (guard(), kept.get(key) ?? null),
    setItem: (key: string, value: string) => (guard(), void kept.set(key, value)),
  });
  put("navigator", privacy);
  put("addEventListener", (name: string, listener: (event: object) => void) =>
    listeners.push([name, listener]),
  );
  return {
    kept,
    say: (name: string, event: object) =>
      listeners.filter(([one]) => one === name).forEach(([, listener]) => listener(event)),
    visit(now = 0) {
      listeners = [];
      const provider = memoryProvider();
      const analytics = createAnalytics({
        store: localStorageConsent(),
        signal: browserSignal(),
        now: () => now,
        provider: () => Promise.resolve(provider),
      });
      analytics.start();
      return analytics;
    },
  };
};

test("a yes or a no is remembered for six months, then asked again", () => {
  for (const choice of ["granted", "refused"] as const) {
    const visitor = browser();
    visitor.visit().choose(choice);
    assert.equal(visitor.visit(1).status(), choice, "on the next page");
    assert.equal(visitor.visit(180 * DAY).status(), choice, "nearly six months on");
    assert.equal(visitor.visit(190 * DAY).status(), "unasked", "after that, a new question");
  }
});

test("a no covers whatever is collected later; a yes covers only what was shown", () => {
  for (const [choice, status] of [
    ["refused", "refused"],
    ["granted", "unasked"],
  ]) {
    const visitor = browser();
    visitor.kept.set(KEY, JSON.stringify({ choice, at: 0, plan: 0 }));
    assert.equal(visitor.visit(DAY).status(), status);
  }
});

test("a browser that says no, by Global Privacy Control or Do Not Track, is not asked", () => {
  assert.equal(
    browser({ privacy: { globalPrivacyControl: true } })
      .visit()
      .status(),
    "refused",
  );
  assert.equal(
    browser({ privacy: { doNotTrack: "1" } })
      .visit()
      .status(),
    "refused",
  );
  assert.equal(
    browser({ privacy: { doNotTrack: "0" } })
      .visit()
      .status(),
    "unasked",
  );
});

test("a saved choice that makes no sense is no choice: never a yes", () => {
  for (const text of [
    "granted",
    "null",
    "{}",
    '{"choice":"granted"}',
    '{"choice":"granted","at":0}',
    '{"choice":"granted","at":"0","plan":1}',
    '{"choice":"yes","at":0,"plan":1}',
  ]) {
    const visitor = browser();
    visitor.kept.set(KEY, text);
    assert.equal(visitor.visit(DAY).status(), "unasked", text);
  }
});

test("where storage is blocked, the choice still holds for the page", () => {
  const visitor = browser({ blocked: true });
  const page = visitor.visit();
  page.choose("refused");
  visitor.say("pageshow", { persisted: true });
  assert.equal(page.status(), "refused");
});

test("a no in another tab, or before coming back to this page, reaches it and what listens", () => {
  for (const [name, event] of [
    ["storage", { key: KEY }],
    ["pageshow", { persisted: true }],
  ] as const) {
    const visitor = browser();
    const page = visitor.visit();
    const heard: Status[] = [];
    page.onStatus((status) => heard.push(status));
    page.choose("granted");
    visitor.kept.set(KEY, JSON.stringify({ choice: "refused", at: 0, plan: 1 }));
    visitor.say("storage", { key: "theme" });
    assert.equal(page.status(), "granted", "another key says nothing about consent");
    visitor.say(name, event);
    assert.equal(page.status(), "refused", name);
    assert.deepEqual(heard, ["unasked", "granted", "refused"], "so what it watched can stop");
  }
});

test("clearing the browser's data in another tab takes the yes back here too", () => {
  const visitor = browser();
  const page = visitor.visit();
  page.choose("granted");
  visitor.kept.clear();
  visitor.say("storage", { key: null });
  assert.equal(page.status(), "unasked");
});
