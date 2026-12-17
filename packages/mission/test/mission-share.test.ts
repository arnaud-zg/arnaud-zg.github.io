import assert from "node:assert/strict";
import test from "node:test";

import { playedLine, shareRun, toastOf } from "../src/arcade/adapters/web.share.ts";
import { missionLabels } from "../src/arcade/domain/labels.ts";

// A desktop browser's edges: its clipboard, and the tab the post opens in.
const desktop = ({ images, words }: { images: boolean; words: boolean }) => {
  const opened: string[] = [];
  const answer = (allowed: boolean) => () =>
    allowed ? Promise.resolve() : Promise.reject(new Error("not allowed"));
  class ClipboardItem {}
  const put = (name: string, value: unknown) =>
    Object.defineProperty(globalThis, name, { value, configurable: true });
  put("ClipboardItem", ClipboardItem);
  put("window", { ClipboardItem, open: (url: string) => opened.push(url) });
  put("navigator", { clipboard: { write: answer(images), writeText: answer(words) } });
  return opened;
};
const card = () => Promise.resolve(new Blob(["png"]));

test("a score image the browser refuses to copy is said, never silent, and the post still opens", async () => {
  for (const words of [true, false]) {
    const opened = desktop({ images: false, words });
    const said = toastOf(await shareRun("I played", card(), false), missionLabels);
    assert.equal(said, missionLabels.imageRefused, `words ${words ? "copied" : "refused too"}`);
    assert.equal(opened.length, 1);
    assert.match(opened[0] ?? "", /text=I%20played/, "the words are in the post already");
  }
});

test("a score image that was copied is said so", async () => {
  desktop({ images: true, words: true });
  const said = toastOf(await shareRun("I played", card(), false), missionLabels);
  assert.equal(said, missionLabels.imageCopied);
});

test("a share sheet used or dismissed says nothing: the player saw it", () => {
  assert.equal(toastOf("shared", missionLabels), undefined);
  assert.equal(toastOf("none", missionLabels), undefined);
});

test("the shared words name each map with its rank, or its game over", () => {
  const played = [
    { title: "OPERATION: GREENFIELD", rank: "A" },
    { title: "OPERATION: SHIP IT", rank: "-" },
  ];
  assert.equal(
    playedLine(missionLabels, { played, score: 1, skills: 1, total: 9 }),
    "OPERATION: GREENFIELD (rank A), OPERATION: SHIP IT (game over)",
  );
});

test("a phone shares the words and the image in its own sheet; dismissed, nothing else opens", async () => {
  for (const dismissed of [false, true]) {
    const opened = desktop({ images: true, words: true });
    const sent: ShareData[] = [];
    Object.assign(navigator, {
      canShare: ({ files }: ShareData) => files?.length === 1,
      share: (data: ShareData) => {
        sent.push(data);
        return dismissed ? Promise.reject(new Error("dismissed")) : Promise.resolve();
      },
    });
    assert.equal(await shareRun("I played", card(), true), dismissed ? "none" : "shared");
    assert.equal(sent[0]?.text, "I played");
    assert.equal(sent[0]?.files?.[0]?.type, "image/png");
    assert.deepEqual(opened, [], "no post behind the player's back");
  }
});

test("a phone that cannot share an image opens the post instead", async () => {
  const opened = desktop({ images: true, words: true });
  Object.assign(navigator, { canShare: () => false });
  assert.equal(await shareRun("I played", card(), true), "image");
  assert.equal(opened.length, 1);
});
