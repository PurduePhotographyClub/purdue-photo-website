const ANONYMOUS_MEMBER_REPORT_PATHS = new Set([
  "/api/member-reports",
  "/api/v1/member-reports",
]);

const ALLOWED_CLIENT_PROXY_HEADERS = [
  "accept",
  "accept-encoding",
  "accept-language",
  "authorization",
  "content-type",
  "cookie",
  "if-modified-since",
  "if-none-match",
  "origin",
  "range",
  "referer",
  "sec-fetch-dest",
  "sec-fetch-mode",
  "sec-fetch-site",
  "user-agent",
  "x-captcha-response",
  "x-csrf-token",
  "x-requested-with",
  "x-turnstile-token",
] as const;

const INTERNAL_API_PATH_PATTERN = /^\/api(?:\/v\d+)?\/internal(?:\/|$)/;
const DISCORD_ONLY_API_PATH_PATTERN =
  /(?:^|\/)(?:by-discord|[^/]+-by-discord|discord-sync-state|discord-rejoin)(?:\/|$)/;

export function isAllowedPublicApiProxyPath(pathname: string): boolean {
  if (!pathname.startsWith("/api/") || pathname.includes("\\") || pathname.includes("\0")) {
    return false;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }

  if (decoded.includes("\\") || decoded.includes("\0") || !decoded.startsWith("/api/")) {
    return false;
  }

  const segments = decoded.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === "..")) {
    return false;
  }

  const normalized = `/${segments.join("/")}`.toLowerCase();
  if (
    INTERNAL_API_PATH_PATTERN.test(normalized) ||
    DISCORD_ONLY_API_PATH_PATTERN.test(normalized)
  ) {
    return false;
  }

  return true;
}

function isAnonymousMemberReportPost(method: string, pathname: string): boolean {
  if (method.toUpperCase() !== "POST") {
    return false;
  }
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "").toLowerCase() : pathname.toLowerCase();
  return ANONYMOUS_MEMBER_REPORT_PATHS.has(normalized);
}

export function getApiProxyForwardHeaders(
  request: Request,
  url: URL,
  internalToken?: string,
) {
  const headers = new Headers();
  for (const headerName of ALLOWED_CLIENT_PROXY_HEADERS) {
    const value = request.headers.get(headerName);
    if (value !== null) {
      headers.set(headerName, value);
    }
  }

  const shouldForwardClientIp = !isAnonymousMemberReportPost(request.method, url.pathname);
  const clientIp = shouldForwardClientIp
    ? request.headers.get("cf-connecting-ip")
    : null;

  headers.set("x-forwarded-host", request.headers.get("host") || url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  if (clientIp) {
    headers.set("x-forwarded-for", clientIp);
  }

  const token = internalToken?.trim();
  if (token) {
    headers.set("x-internal-token", token);
  }

  return headers;
}
