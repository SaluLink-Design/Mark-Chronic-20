"use client";
import { useEffect, useMemo, useState } from "react";
import { ICDCode } from "@/types";

export default function AssessmentPage() {
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<
    | "notes"
    | "icd"
    | "treatments"
    | "evidence"
    | "medicines"
    | "summary"
  >("notes");

  const [selectedCondition, setSelectedCondition] = useState<string | null>(null);
  const [icdOptions, setIcdOptions] = useState<ICDCode[]>([]);
  const [selectedICD, setSelectedICD] = useState<ICDCode[]>([]);

  const [diagnostic, setDiagnostic] = useState<{ code: string; name: string; coverageCount: number }[]>([]);
  const [ongoing, setOngoing] = useState<{ code: string; name: string; coverageCount: number }[]>([]);
  const [selectedProcedures, setSelectedProcedures] = useState<Record<string, number>>({});

  const [evidence, setEvidence] = useState<{ name: string; note?: string }[]>([]);

  const [medicineList, setMedicineList] = useState<any[]>([]);
  const [selectedMeds, setSelectedMeds] = useState<Record<string, { motivation?: string }>>({});

  const caseId = useMemo(() => `case_${Date.now()}`, []);

  const onAnalyse = async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Analysis failed");
      setResults(data);
      setStep("icd");
      const top = data?.conditions?.[0];
      if (top?.condition) {
        setSelectedCondition(top.condition);
        const r = await fetch("/api/icd", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ condition: top.condition }) });
        const icd = await r.json();
        setIcdOptions((icd?.icd || []).map((i: any) => ({
          code: i.code,
          description: i.description,
          condition: top.condition,
          system: i.system,
        })));
      }
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const fetchTreatments = async () => {
    if (!selectedCondition) return;
    const res = await fetch("/api/treatments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ condition: selectedCondition }) });
    const data = await res.json();
    setDiagnostic((data?.diagnostic || []).map((x: any) => ({ code: x.code, name: x.name, coverageCount: x.coverageCount ?? 0 })));
    setOngoing((data?.ongoing || []).map((x: any) => ({ code: x.code, name: x.name, coverageCount: x.coverageCount ?? 0 })));
  };

  const fetchMedicines = async () => {
    if (!selectedCondition) return;
    const res = await fetch("/api/medicines", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ condition: selectedCondition }) });
    const data = await res.json();
    setMedicineList(data?.items || []);
  };

  const saveCase = () => {
    const file = {
      id: caseId,
      createdAt: new Date().toISOString(),
      notes,
      condition: selectedCondition || undefined,
      icdCodes: selectedICD,
      selectedProcedures: Object.entries(selectedProcedures).map(([code, count]) => ({ code, count })),
      evidence,
      medicines: Object.entries(selectedMeds).map(([name, v]) => ({ name, motivation: v.motivation })),
    };
    const existing = JSON.parse(localStorage.getItem("salulink_cases") || "[]");
    const next = [file, ...existing];
    localStorage.setItem("salulink_cases", JSON.stringify(next));
  };

  useEffect(() => {
    if (step === "treatments") fetchTreatments();
    if (step === "medicines") fetchMedicines();
  }, [step]);

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-12 gap-6">
      <aside className="col-span-12 md:col-span-3 border border-black/10 dark:border-white/20 rounded p-4 h-fit">
        <h2 className="font-semibold mb-3">Case Management</h2>
        <button
          className="w-full mb-2 px-3 py-2 rounded bg-black/80 text-white dark:bg-white/80 dark:text-black"
          onClick={saveCase}
          disabled={step !== "summary"}
        >
          Save Case
        </button>
        <CaseList />
      </aside>

      <main className="col-span-12 md:col-span-9 flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Chronic Treatment Workflow</h1>

        {step === "notes" && (
          <section className="flex flex-col gap-4">
            <label className="text-sm opacity-80">Initial Assessment Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter clinical notes, symptoms, history..."
              className="w-full h-48 p-4 rounded border border-black/10 dark:border-white/20 outline-none"
            />
            <div className="flex gap-3">
              <button onClick={onAnalyse} disabled={loading || !notes.trim()} className="px-4 py-2 rounded btn-brand disabled:opacity-50">
                {loading ? "Analysing..." : "Analyse"}
              </button>
            </div>
            {error && <div className="text-red-600 text-sm" role="alert">{error}</div>}
          </section>
        )}

        {step === "icd" && (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-70">Detected condition</div>
                <div className="font-medium">{selectedCondition}</div>
              </div>
              <button onClick={() => setStep("notes")} className="text-sm underline">Edit Notes</button>
            </div>
            <div>
              <div className="mb-2 text-sm opacity-70">Select ICD-10 codes</div>
              <div className="flex flex-col gap-2">
                {icdOptions.map((icd) => {
                  const checked = !!selectedICD.find((x) => x.code === icd.code);
                  return (
                    <label key={icd.code} className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedICD([...selectedICD, icd]);
                          else setSelectedICD(selectedICD.filter((x) => x.code !== icd.code));
                        }}
                      />
                      <div>
                        <div className="font-medium">{icd.code}</div>
                        <div className="text-sm opacity-80">{icd.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end">
              <button onClick={() => setStep("treatments")} disabled={selectedICD.length === 0} className="px-4 py-2 rounded btn-brand disabled:opacity-50">Confirm ICD Codes</button>
            </div>
          </section>
        )}

        {step === "treatments" && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Treatment Basket</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="mb-2 font-semibold">Diagnostic</div>
                <div className="flex flex-col gap-2">
                  {diagnostic.map((d) => (
                    <ProcRow key={d.code} item={d} value={selectedProcedures[d.code] || 0} onChange={(v) => setSelectedProcedures({ ...selectedProcedures, [d.code]: Math.min(Math.max(v, 0), d.coverageCount || 0) })} />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 font-semibold">Ongoing Management</div>
                <div className="flex flex-col gap-2">
                  {ongoing.map((d) => (
                    <ProcRow key={d.code} item={d} value={selectedProcedures[d.code] || 0} onChange={(v) => setSelectedProcedures({ ...selectedProcedures, [d.code]: Math.min(Math.max(v, 0), d.coverageCount || 0) })} />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep("icd")} className="px-4 py-2 rounded border border-black/10">Back</button>
              <button onClick={() => setStep("evidence")} className="px-4 py-2 rounded btn-brand">Confirm Treatment</button>
            </div>
          </section>
        )}

        {step === "evidence" && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Evidence</h2>
            <EvidenceForm onAdd={(e) => setEvidence([...evidence, e])} />
            <ul className="list-disc pl-6">
              {evidence.map((e, i) => (
                <li key={i} className="text-sm">{e.name}{e.note ? ` — ${e.note}` : ""}</li>
              ))}
            </ul>
            <div className="flex justify-between">
              <button onClick={() => setStep("treatments")} className="px-4 py-2 rounded border border-black/10">Back</button>
              <button onClick={() => setStep("medicines")} className="px-4 py-2 rounded btn-brand">Next</button>
            </div>
          </section>
        )}

        {step === "medicines" && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Medicines</h2>
            <div className="flex flex-col gap-3">
              {medicineList.map((m) => {
                const sel = selectedMeds[m.name];
                return (
                  <div key={m.name} className="border border-black/10 dark:border-white/20 rounded p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-sm opacity-70">{m.medicineClass} — {m.activeIngredient} — {m.strength}</div>
                        <div className="text-sm opacity-70">CDA Core/Priority/Saver: R{m.cdaCorePrioritySaver} • Exec/Comprehensive: R{m.cdaExecutiveComprehensive}</div>
                        {m.excludedPlans?.length > 0 && (
                          <div className="text-xs mt-1 text-amber-600">Excluded on: {m.excludedPlans.join(", ")}</div>
                        )}
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={!!sel} onChange={(e) => {
                          if (e.target.checked) setSelectedMeds({ ...selectedMeds, [m.name]: {} });
                          else {
                            const { [m.name]: _, ...rest } = selectedMeds;
                            setSelectedMeds(rest);
                          }
                        }} />
                        Select
                      </label>
                    </div>
                    {!!sel && (
                      <textarea
                        placeholder="If excluded from plan, provide motivation"
                        className="mt-3 w-full p-2 rounded border border-black/10 dark:border-white/20 text-sm"
                        value={sel.motivation || ""}
                        onChange={(e) => setSelectedMeds({ ...selectedMeds, [m.name]: { motivation: e.target.value } })}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep("evidence")} className="px-4 py-2 rounded border border-black/10">Back</button>
              <button onClick={() => setStep("summary")} className="px-4 py-2 rounded btn-brand">Next</button>
            </div>
          </section>
        )}

        {step === "summary" && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-medium">Claim Summary</h2>
            <div className="text-sm">
              <div><span className="font-semibold">Condition:</span> {selectedCondition}</div>
              <div className="mt-2"><span className="font-semibold">ICD-10 Codes:</span></div>
              <ul className="list-disc pl-6">
                {selectedICD.map((i) => (
                  <li key={i.code}>{i.code} — {i.description}</li>
                ))}
              </ul>
              <div className="mt-2"><span className="font-semibold">Treatments:</span></div>
              <ul className="list-disc pl-6">
                {Object.entries(selectedProcedures).filter(([_, c]) => c > 0).map(([code, count]) => {
                  const found = [...diagnostic, ...ongoing].find((p) => p.code === code);
                  return <li key={code}>{found?.name || code} — {count}x</li>;
                })}
              </ul>
              <div className="mt-2"><span className="font-semibold">Evidence:</span></div>
              <ul className="list-disc pl-6">
                {evidence.map((e, idx) => (
                  <li key={idx}>{e.name}{e.note ? ` — ${e.note}` : ""}</li>
                ))}
              </ul>
              <div className="mt-2"><span className="font-semibold">Medicines:</span></div>
              <ul className="list-disc pl-6">
                {Object.entries(selectedMeds).map(([name, v]) => (
                  <li key={name}>{name}{v.motivation ? ` — Motivation: ${v.motivation}` : ""}</li>
                ))}
              </ul>
            </div>
            <div className="flex gap-3">
              <button onClick={() => window.print()} className="px-4 py-2 rounded border border-black/10">Export PDF</button>
              <button onClick={saveCase} className="px-4 py-2 rounded btn-brand">Save Case</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function ProcRow({ item, value, onChange }: { item: { name: string; code: string; coverageCount: number }; value: number; onChange: (v: number) => void }) {
  return (
    <div className="border border-black/10 dark:border-white/20 rounded p-3 flex items-center justify-between gap-3">
      <div>
        <div className="font-medium">{item.name}</div>
        <div className="text-sm opacity-70">Code {item.code} • Covered {item.coverageCount ?? 0}x</div>
      </div>
      <div className="flex items-center gap-2">
        <button className="px-2 py-1 rounded border" onClick={() => onChange(Math.max(0, value - 1))}>-</button>
        <div className="w-8 text-center">{value}</div>
        <button className="px-2 py-1 rounded border" onClick={() => onChange(Math.min((item.coverageCount ?? 0), value + 1))}>+</button>
      </div>
    </div>
  );
}

function EvidenceForm({ onAdd }: { onAdd: (e: { name: string; note?: string }) => void }) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="flex flex-col md:flex-row gap-3">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="File or report name" className="flex-1 p-2 rounded border border-black/10 dark:border-white/20" />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="flex-1 p-2 rounded border border-black/10 dark:border-white/20" />
      <button onClick={() => { if (!name.trim()) return; onAdd({ name, note: note.trim() || undefined }); setName(""); setNote(""); }} className="px-3 py-2 rounded bg-foreground text-background">Add</button>
    </div>
  );
}

function CaseList() {
  const [cases, setCases] = useState<any[]>([]);
  useEffect(() => {
    const load = () => setCases(JSON.parse(localStorage.getItem("salulink_cases") || "[]"));
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  return (
    <div className="mt-3">
      <div className="text-sm opacity-70 mb-1">Saved Cases</div>
      <div className="flex flex-col gap-2 max-h-64 overflow-auto">
        {cases.length === 0 && <div className="text-xs opacity-60">No cases yet</div>}
        {cases.map((c) => (
          <div key={c.id} className="border border-black/10 dark:border-white/20 rounded p-2 text-xs">
            <div className="font-medium">{c.condition || "Unknown condition"}</div>
            <div className="opacity-70">{new Date(c.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}


