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
    const items = (protocol?.medicines || []).map((m: any) => ({
      name: m.name,
      activeIngredient: m.active_ingredient,
      medicineClass: m.medicine_class,
      strength: m.strength,
      cdaCorePrioritySaver: m.costs?.core_priority_saver ?? 0,
      cdaExecutiveComprehensive: m.costs?.executive_comprehensive ?? m.costs?.cda_executive_comprehensive ?? 0,
      excludedPlans: m.excluded_plans || [],
    }));

    return NextResponse.json({ items }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Bad request" }, { status: 400 });
  }
}


