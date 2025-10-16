import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch("http://localhost:8000/treatment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ condition: body?.condition }),
    });
    const data = await res.json();
    if (!res.ok) return NextResponse.json(data, { status: res.status });

    // treatment endpoint returns protocol; extract icd codes
    const icd = (data?.protocol?.icd_codes || []).map((i: any) => ({
      code: i.code,
      description: i.description,
      system: data?.protocol?.system,
    }));

    return NextResponse.json({ icd }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Bad request" }, { status: 400 });
  }
}


