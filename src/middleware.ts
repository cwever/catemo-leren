import { NextResponse, type NextRequest } from "next/server";
import { lerenAan } from "@/lib/flag";

// Het verzoek zelf doet er niet toe: de vlag geldt voor alle routes.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function middleware(_req: NextRequest) {
  if (!lerenAan()) {
    return new NextResponse("Niet gevonden", { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  // Alles, ook /api en statische bestanden: een uitgeschakelde app lekt niets.
  matcher: "/:path*",
};
