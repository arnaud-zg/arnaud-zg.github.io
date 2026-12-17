// The faces of the buttons around the stage: the tools' icons, and the two lines of an end button.
import { glyphWords } from "./pixel.font.ts";

export type EndWords = { title: string; note: string };
export const paintEndButton = ({
  button,
  words,
}: {
  button: HTMLButtonElement;
  words: EndWords;
}) => {
  button.setAttribute("aria-label", `${words.title}. ${words.note.toLowerCase()}`);
  button.innerHTML = `<span class="op-end-title">${glyphWords(words.title)}</span><span class="op-end-note">${glyphWords(words.note)}</span>`;
};

const SPEAKER = '<path d="M4 9h4l5-4v14l-5-4H4z" />';
export const ICONS = {
  on: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${SPEAKER}<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>`,
  off: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${SPEAKER}<path d="m17 9 5 6m0-6-5 6" /></svg>`,
  close:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>',
  pause:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>',
};
