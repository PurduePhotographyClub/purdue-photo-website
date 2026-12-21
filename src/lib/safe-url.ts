const ALLOWED_HREF_PROTOCOLS = new Set(["http:", "https:"]);
const ALLOWED_DISCORD_OAUTH_HOSTS = new Set(["discord.com", "www.discord.com"]);
const ALLOWED_DISCORD_OAUTH_PATHS = new Set(["/oauth2/authorize", "/api/oauth2/authorize"]);
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

/**
 * Returns a sanitized href if it is a single-slash relative path or an http(s) URL.
 * Rejects javascript:, data:, vbscript:, protocol-relative // URLs, and control characters.
 */
export function getSafeHref(rawUrl: string | null | undefined): string | null {
  if (typeof rawUrl !== "string") {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") || trimmed.startsWith("/\\") ? null : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return ALLOWED_HREF_PROTOCOLS.has(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Validates the redirect destination returned by /api/auth/link-social.
 * Permits only same-origin relative paths, same-origin URLs, or https://discord.com/oauth2/authorize.
 */
export function getSafeDiscordRedirectUrl(
  rawUrl: string | null | undefined,
  currentOrigin: string,
): string | null {
  if (typeof rawUrl !== "string") {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") || trimmed.startsWith("/\\") ? null : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.origin === currentOrigin && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
      return parsed.toString();
    }
    if (
      parsed.protocol === "https:" &&
      ALLOWED_DISCORD_OAUTH_HOSTS.has(parsed.hostname.toLowerCase()) &&
      ALLOWED_DISCORD_OAUTH_PATHS.has(parsed.pathname)
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
