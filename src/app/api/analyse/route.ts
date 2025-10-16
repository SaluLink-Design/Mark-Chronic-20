import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch("http://localhost:8000/diagnose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: body?.text || "", system_hint: body?.system_hint || null }),
    });
    const data = await res.json();
    if (!res.ok) return NextResponse.json(data, { status: res.status });

    // Normalize to conditions array expected by UI
    return NextResponse.json({ conditions: data?.results || [] }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Bad request" }, { status: 400 });
  }
}


