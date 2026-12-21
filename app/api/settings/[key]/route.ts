import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const setting = await prisma.siteSetting.findUnique({
      where: { key },
    });

    // A missing key is not an error: callers fall back to their default value.
    // Returning 200/null avoids a 404 in the browser console on every page load
    // when the setting has not been seeded in the database yet.
    return NextResponse.json(setting ?? null);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { key } = await params;
    const body = await request.json();
    const { value, type, category, description } = body;

    const setting = await prisma.siteSetting.upsert({
      where: { key },
      update: {
        ...(value !== undefined && { value }),
        ...(type && { type }),
        ...(category && { category }),
        ...(description !== undefined && { description }),
      },
      create: {
        key,
        value: value ?? null,
        type: type || "STRING",
        category: category || "GENERAL",
        description: description ?? null,
      },
    });

    return NextResponse.json(setting);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error updating setting:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { key } = await params;
    await prisma.siteSetting.delete({
      where: { key },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
