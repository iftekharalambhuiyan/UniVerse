import type { NextRequest } from "next/server";
import { removeUpload, saveUpload } from "@/lib/server/files";
import { route } from "@/lib/server/http";

/** multipart form, field "file": a PNG, JPEG or WebP university ID card photo up to 5 MB. */
export const POST = route(async (req: NextRequest) => saveUpload(req, "idcard"));
export const DELETE = route(async (req: NextRequest) => removeUpload(req, "idcard"));
