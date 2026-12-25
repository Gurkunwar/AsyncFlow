export const SITE_URL = "https://www.asyncflow.space";
export const REPO_URL = "https://github.com/Gurkunwar/AsyncFlow";

export const links = {
  repo: REPO_URL,
  author: "https://github.com/Gurkunwar",
  support: "https://discord.gg/575ckXFtFG",
  coffee: "https://buymeacoffee.com/gurkunwarsingh",
};

/** Links to a file in the repository, optionally at a line. */
export const source = (path: string) => `${REPO_URL}/blob/main/${path}`;
