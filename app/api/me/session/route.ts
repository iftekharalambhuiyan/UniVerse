import type { NextRequest } from "next/server";
import { ip, me, route } from "@/lib/server/http";

function parseBrowser(ua: string) {
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return "Chrome";
  if (/Firefox\//i.test(ua)) return "Firefox";
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return "Safari";
  return "Browser";
}

function parseOs(ua: string) {
  if (/Windows NT/i.test(ua)) return "Windows";
  if (/Mac OS X/i.test(ua) && !/iPhone|iPad|iPod/i.test(ua)) return "macOS";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Linux/i.test(ua)) return "Linux";
  return "Unknown OS";
}

function isMobile(ua: string) {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
}

/** Returns the current device and IP address for the signed-in session */
export const GET = route(async (req: NextRequest) => {
  await me(req);
  const ua = req.headers.get("user-agent") ?? "";
  const browser = parseBrowser(ua);
  const os = parseOs(ua);
  return {
    device: `${browser} on ${os}`,
    browser,
    os,
    mobile: isMobile(ua),
    ip: ip(req),
  };
});
