// The picture a shared link shows: the tags every network reads, for both page shells.
export type SocialImage = {
  // From the root of the origin: several sites there can share one.
  readonly path: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
};

export const socialTags = (image: SocialImage | undefined, origin: string | URL) =>
  image
    ? [
        { property: "og:image", content: new URL(image.path, origin).href },
        { property: "og:image:width", content: `${image.width}` },
        { property: "og:image:height", content: `${image.height}` },
        { property: "og:image:alt", content: image.alt },
      ]
    : [];
