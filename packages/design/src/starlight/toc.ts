// On phones, Starlight's table of contents shows the section being read. It writes that name with
// `textContent`, which swaps a node: with the `:has()` rules of Starlight and its view modes on
// `body`, the browser then works out the style of the whole page again, at every section scrolled
// past and at every width. Here the same name goes into the text already there, and only that
// text is drawn again.

// What this needs of an element, and of the text to put inside it.
type Words = { data: string };
type Shown<T> = { textContent: string | null; replaceChildren(text: T): void };

export const keepText = <T extends Words>(shown: Shown<NoInfer<T>>, text: T) => {
  text.data = shown.textContent ?? "";
  shown.replaceChildren(text);
  Object.defineProperty(shown, "textContent", {
    configurable: true,
    get: () => text.data,
    set: (words: string | null) => {
      if (words !== text.data) text.data = words ?? "";
    },
  });
};
