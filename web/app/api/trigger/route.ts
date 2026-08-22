import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const slot: string | undefined = body.slot;
  const employeeIds: string[] | undefined = body.employeeIds;

  if (slot !== "morning" && slot !== "evening") {
    return NextResponse.json({ error: 'slot must be "morning" or "evening"' }, { status: 400 });
  }

  const botUrl = process.env.BOT_URL;
  const secret = process.env.BOT_TRIGGER_SECRET;
  if (!botUrl || !secret) {
    return NextResponse.json({ error: "BOT_URL / BOT_TRIGGER_SECRET not configured" }, { status: 500 });
  }

  try {
    const res = await fetch(`${botUrl}/trigger`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-trigger-secret": secret },
      body: JSON.stringify({ slot, employeeIds }),
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: data.error || "Bot rejected the trigger" }, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: `Could not reach the bot at ${botUrl} — is it running?` },
      { status: 502 }
    );
  }
}
