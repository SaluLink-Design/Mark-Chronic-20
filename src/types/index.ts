export type SystemType = "cardiovascular" | "endocrine_metabolic";

export interface ICDCode {
  code: string;
  description: string;
  condition: string;
  system: SystemType;
}

export interface ProcedureItem {
  name: string;
  code: string;
  coverageCount: number | null;
  type: "diagnostic" | "ongoing";
}

export interface MedicineItem {
  name: string;
  activeIngredient: string;
  medicineClass: string;
  strength: string;
  cdaCorePrioritySaver: number;
  cdaExecutiveComprehensive: number;
  excludedPlans: string[]; // use plan keys e.g. ["keycare"]
}

export interface ConditionSummary {
  name: string;
  system: SystemType;
  icdCodes: ICDCode[];
  diagnostic: ProcedureItem[];
  ongoing: ProcedureItem[];
  medicines: MedicineItem[];
  specialistCoverage?: number | null;
}

export interface CaseFile {
  id: string;
  createdAt: string;
  notes: string;
  condition?: string;
  icdCodes?: ICDCode[];
  selectedProcedures?: { code: string; count: number }[];
  evidence?: { name: string; note?: string }[];
  medicines?: { name: string; motivation?: string }[];
}


