import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Handle flyingdarkdev.online domain redirect
  if (request.headers.get("host") === "flyingdarkdev.online") {
    return NextResponse.redirect(
      "https://fuckvideoeditor.flyingdarkdev.online/why-not-capcut",
      301
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
