import type { NextRequest } from "next/server";
import { endSession, route } from "@/lib/server/http";

export const POST = route((req: NextRequest) => endSession(req));
