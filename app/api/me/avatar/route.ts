import type { NextRequest } from "next/server";
import { removeUpload, saveUpload } from "@/lib/server/files";
import { route } from "@/lib/server/http";

/** multipart form, field "file": a PNG, JPEG or WebP photo up to 2 MB. Returns the updated profile. */
export const POST = route(async (req: NextRequest) => saveUpload(req, "avatar"));
export const DELETE = route(async (req: NextRequest) => removeUpload(req, "avatar"));
