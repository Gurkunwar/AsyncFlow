import { data } from "react-router";

export const meta = () => [{ title: "Page not found | AsyncFlow" }, { name: "robots", content: "noindex" }];

export function clientLoader() {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
