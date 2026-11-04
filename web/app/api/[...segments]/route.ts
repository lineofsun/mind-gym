import { handleApiRequest } from "@/lib/server/router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const GET = handleApiRequest;
export const POST = handleApiRequest;
export const DELETE = handleApiRequest;
