import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import {
  canAccessAdminPath,
  getDefaultAdminPath,
  isGlobalStaffRole,
  normalizeManagerScopes,
  type ServiceManagerScope,
} from "@/lib/service-manager-access";

type SessionPayload = {
  user?: App.Locals["user"];
  session?: App.Locals["session"];
  managerScopes?: ServiceManagerScope[];
};

const DASHBOARD_VERIFY_PATH = "/dashboard/verify";
const GALLERY_ROBOTS_TAG = "noindex, nofollow, noimageindex, noarchive";
const SESSION_AWARE_PATHS = new Set([
  "/activate",
  "/login",
  "/membership",
  "/register",
]);

const SECURITY_HEADERS = new Map([
  ["Content-Security-Policy", [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
  ].join("; ")],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
]);

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const normalizedPathname = normalizePathname(pathname);

  if (normalizedPathname.startsWith("/_astro/") || normalizedPathname.startsWith("/favicon")) {
    return withSecurityHeaders(await next(), normalizedPathname);
  }

  const { user, session, managerScopes } = shouldResolveSession(normalizedPathname)
    ? await resolveSession(context.request, context.url)
    : { user: null, session: null, managerScopes: [] };
  context.locals.user = user;
  context.locals.session = session;
  context.locals.managerScopes = managerScopes;

  if (user?.suspendedUntil && new Date(user.suspendedUntil) > new Date()) {
    if (
      normalizedPathname === "/dashboard" ||
      normalizedPathname.startsWith("/dashboard/") ||
      normalizedPathname === "/activate" ||
      normalizedPathname === "/login"
    ) {
      return withSecurityHeaders(context.redirect("/403"), normalizedPathname);
    }
  }

  if (normalizedPathname === "/dashboard" || normalizedPathname.startsWith("/dashboard/")) {
    if (!user || !session) {
      return withSecurityHeaders(context.redirect("/login"), normalizedPathname);
    }

    if (user.membershipExpiresAt && new Date(user.membershipExpiresAt) <= new Date()) {
      context.locals.user = { ...user, tier: null, membershipExpiresAt: null, activatedAt: null };
    }

    const currentUser = context.locals.user;
    if (!currentUser) {
      return withSecurityHeaders(context.redirect("/login"), normalizedPathname);
    }

    const isVerified = isAccountVerified(currentUser);
    if (!isVerified && normalizedPathname !== DASHBOARD_VERIFY_PATH) {
      return withSecurityHeaders(context.redirect(DASHBOARD_VERIFY_PATH), normalizedPathname);
    }

    if (isVerified && normalizedPathname === DASHBOARD_VERIFY_PATH) {
      return withSecurityHeaders(context.redirect("/dashboard"), normalizedPathname);
    }

    if (normalizedPathname === "/dashboard/admin" || normalizedPathname.startsWith("/dashboard/admin/")) {
      const role = currentUser.role;
      if (!canAccessAdminPath(role, managerScopes, normalizedPathname)) {
        return withSecurityHeaders(context.redirect("/403"), normalizedPathname);
      }

      if (normalizedPathname === "/dashboard/admin") {
        const defaultAdminPath = getDefaultAdminPath(role, managerScopes);
        return withSecurityHeaders(context.redirect(defaultAdminPath ?? "/403"), normalizedPathname);
      }
    }

    const isPrivileged = isGlobalStaffRole(currentUser.role);
    const isActivated = !!currentUser.activatedAt || !!currentUser.tier || isPrivileged;
    const memberOnlyRoutes = [
      "/dashboard/competitions",
    ];

    if (!isActivated && memberOnlyRoutes.some((route) => normalizedPathname.startsWith(route))) {
      return withSecurityHeaders(context.redirect("/403"), normalizedPathname);
    }
  }

  if (normalizedPathname === "/activate" && user && session && !isAccountVerified(user)) {
    return withSecurityHeaders(context.redirect(DASHBOARD_VERIFY_PATH), normalizedPathname);
  }

  return withSecurityHeaders(await next(), normalizedPathname);
});

function withSecurityHeaders(response: Response, pathname: string) {
  const headers = new Headers(response.headers);
  for (const [name, value] of SECURITY_HEADERS) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }

  if (pathname.startsWith("/dashboard")) {
    headers.set("Cache-Control", "private, no-store");
  }

  if (
    pathname === "/gallery" ||
    pathname === "/gallery/" ||
    pathname.startsWith("/profile/")
  ) {
    headers.set("X-Robots-Tag", GALLERY_ROBOTS_TAG);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function shouldResolveSession(pathname: string) {
  const normalizedPathname = normalizePathname(pathname);
  return (
    normalizedPathname === "/dashboard" ||
    normalizedPathname.startsWith("/dashboard/") ||
    SESSION_AWARE_PATHS.has(normalizedPathname)
  );
}

function normalizePathname(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function isAccountVerified(user: App.Locals["user"]) {
  return !!user?.discordId;
}

async function resolveSession(request: Request, currentUrl: URL): Promise<Required<SessionPayload>> {
  const cookie = request.headers.get("cookie");
  if (!cookie) {
    return { user: null, session: null, managerScopes: [] };
  }

  try {
    const clientIp = request.headers.get("cf-connecting-ip");
    const sessionHeaders: Record<string, string> = {
      Accept: "application/json",
      Cookie: cookie,
      "x-forwarded-host": currentUrl.host,
      "x-forwarded-proto": currentUrl.protocol.replace(":", ""),
    };
    if (clientIp) {
      sessionHeaders["x-forwarded-for"] = clientIp;
    }
    const sessionRequestInit: RequestInit = {
      headers: sessionHeaders,
    };
    const dashboardSessionResponse = await fetchApi(
      new URL("/api/dashboard/session", currentUrl.origin),
      sessionRequestInit,
    ).catch(() => null);
    const response = dashboardSessionResponse?.ok
      ? dashboardSessionResponse
      : await fetchApi(new URL("/api/auth/get-session", currentUrl.origin), sessionRequestInit);

    if (!response.ok) {
      return { user: null, session: null, managerScopes: [] };
    }

    const payload = (await response.json().catch(() => null)) as SessionPayload | null;
    return {
      user: payload?.user ?? null,
      session: payload?.session ?? null,
      managerScopes: normalizeManagerScopes(payload?.managerScopes),
    };
  } catch {
    return { user: null, session: null, managerScopes: [] };
  }
}

async function fetchApi(url: URL, init: RequestInit) {
  if (!env.API_WORKER) {
    return Response.json({ error: "API Worker binding is not configured." }, { status: 503 });
  }

  return env.API_WORKER.fetch(createApiWorkerRequest(url, init));
}

function createApiWorkerRequest(url: URL, init: RequestInit) {
  return new Request(new URL(`${url.pathname}${url.search}`, "https://api.internal"), withInternalToken(init));
}

function withInternalToken(init: RequestInit) {
  const token = env.WEBSITE_PROXY_INTERNAL_TOKEN?.trim() || env.INTERNAL_TOKEN?.trim();
  if (!token) {
    return init;
  }

  const headers = new Headers(init.headers);
  headers.set("x-internal-token", token);

  return {
    ...init,
    headers,
  };
}
