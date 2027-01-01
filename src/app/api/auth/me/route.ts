import { NextResponse } from "next/server";
import { getPermissions } from "@/lib/permissions";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const { admin } = await getPermissions(user.id);
  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, admin },
  });
}
