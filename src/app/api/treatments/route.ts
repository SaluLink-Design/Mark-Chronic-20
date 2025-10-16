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

    const protocol = data?.protocol || {};
    const diagnostic = (protocol?.diagnostic_procedures || []).map((p: any) => ({ name: p.name, code: p.code, coverageCount: p.coverage_count ?? 0 }));
    const ongoing = (protocol?.ongoing_procedures || []).map((p: any) => ({ name: p.name, code: p.code, coverageCount: p.coverage_count ?? 0 }));
    const specialistCoverage = protocol?.specialist_coverage || 0;

    return NextResponse.json({ diagnostic, ongoing, specialistCoverage }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Bad request" }, { status: 400 });
  }
}


