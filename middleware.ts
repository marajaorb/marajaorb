import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const protectedRoutes = ["/dashboard", "/projects", "/daily", "/backup", "/settings", "/pendencias"];

export async function middleware(request: NextRequest) {
  try {
    const { supabase, response } = await updateSession(request);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const path = request.nextUrl.pathname;
    const isProtected = protectedRoutes.some((route) => path === route || path.startsWith(`${route}/`));

    if (path === "/") {
      const target = user ? "/dashboard" : "/login";
      return NextResponse.redirect(new URL(target, request.url));
    }

    if (!user && isProtected) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", path);
      return NextResponse.redirect(loginUrl);
    }

    if (user && path.startsWith("/login")) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return response;
  } catch {
    return NextResponse.next({ request });
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
