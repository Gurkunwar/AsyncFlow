import { SITE_URL } from "@/content/site";

export function pageMeta({ title, description, path }: { title: string; description: string; path: string }) {
  const url = SITE_URL + path;
  const image = `${SITE_URL}/og-image.jpg`;
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "AsyncFlow" },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

/** Pages behind the login: a title, and nothing for search engines. */
export const appMeta = (title: string) => [
  { title: `${title} | AsyncFlow` },
  { name: "robots", content: "noindex" },
];
