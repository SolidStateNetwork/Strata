import { AppRoute } from "./ipc";

export interface ParsedLocation {
  route: AppRoute;
  remoteId: string | null;
  query: string;
  filter: string;
  tab: string;
}

export function parseAppLocation(
  pathname: string,
  search: string,
  fallbackRemoteId: string,
): ParsedLocation {
  const params = new URLSearchParams(search);
  const query = params.get("q") ?? "";
  const filter = params.get("filter") ?? "all";
  const tab = params.get("tab") ?? "queue";

  if (pathname === "/activity") {
    return { route: "activity", remoteId: null, query, filter, tab };
  }
  if (pathname === "/onboarding") {
    return { route: "onboarding", remoteId: null, query, filter, tab };
  }
  if (pathname === "/settings") {
    return { route: "settings", remoteId: null, query, filter, tab };
  }

  const remoteMatch = pathname.match(/^\/remotes\/([^/]+)\/files\/?$/);
  if (remoteMatch) {
    return {
      route: "files",
      remoteId: decodeURIComponent(remoteMatch[1]),
      query,
      filter,
      tab,
    };
  }

  return {
    route: "files",
    remoteId: fallbackRemoteId,
    query,
    filter,
    tab,
  };
}

export function buildRouteUrl(
  route: AppRoute,
  opts: {
    remoteId?: string;
    query?: string;
    filter?: string;
    tab?: string;
    preserveSearch?: string;
  } = {},
): string {
  let pathname = "/";
  if (route === "activity") {
    pathname = "/activity";
  } else if (route === "onboarding") {
    pathname = "/onboarding";
  } else if (route === "settings") {
    pathname = "/settings";
  } else {
    const id = encodeURIComponent(opts.remoteId ?? "gdrive-work");
    pathname = `/remotes/${id}/files`;
  }

  const existing = new URLSearchParams(opts.preserveSearch ?? "");
  const next = new URLSearchParams();

  // Keep explicit theme/motion debug overrides during in-app navigation
  const theme = existing.get("theme");
  if (theme === "dark" || theme === "light") next.set("theme", theme);
  const motion = existing.get("motion");
  if (motion === "reduced") next.set("motion", motion);

  if (route === "files") {
    if (opts.query) next.set("q", opts.query);
    if (opts.filter && opts.filter !== "all") next.set("filter", opts.filter);
  } else if (route === "activity") {
    if (opts.tab && opts.tab !== "queue") next.set("tab", opts.tab);
  }

  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
