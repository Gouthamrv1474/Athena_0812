import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, authConfig, verifySessionValue } from "@/lib/auth";

// Gate the whole demo behind the shared login. Static assets and the login endpoints stay open.
export async function proxy(request: NextRequest) {
  if (!authConfig().enforced) return NextResponse.next();

  const ok = await verifySessionValue(request.cookies.get(SESSION_COOKIE)?.value);
  if (ok) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api/login|api/logout|login|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
