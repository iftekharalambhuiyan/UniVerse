import type { NextRequest } from "next/server";
import { refreshSession, route } from "@/lib/server/http";

/** Call when the API answers 401: trades the refresh cookie for a fresh access token and refresh token */
export const POST = route((req: NextRequest) => refreshSession(req));
