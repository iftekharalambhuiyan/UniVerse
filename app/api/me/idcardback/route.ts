import type { NextRequest } from "next/server";
import { removeUpload, saveUpload } from "@/lib/server/files";
import { route } from "@/lib/server/http";

/** multipart form, field "file": a PNG, JPEG or WebP photo of the back of the university ID card, up to 5 MB. */
export const POST = route(async (req: NextRequest) => saveUpload(req, "idcardback"));
export const DELETE = route(async (req: NextRequest) => removeUpload(req, "idcardback"));
