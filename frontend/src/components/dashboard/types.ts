import type { Dispatch, SetStateAction } from "react";
import type { MapLayerState } from "../OsmWorkspaceMap";
import type { StaffRole } from "../../lib/octoberZayedData";
import type { Decision } from "../../lib/decisions";

export interface AgentFindingItem {
  agent_role: string;
  status: string;
  summary?: string;
  key_points?: string[];
  facts?: string[];
  assumptions?: string[];
  ungrounded_numbers?: string[];
  numeric_grounding_score?: number;
  error?: string;
}

export interface MultiAgentResponse {
  executed: boolean;
  status: string;
  provider: string;
  message: string;
  findings: AgentFindingItem[];
  synthesis: string;
  grounding_warnings?: string[];
}

export interface DashboardSharedProps {
  lang: "ar" | "en";
  setLang: Dispatch<SetStateAction<"ar" | "en">>;
  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;
  isAr: boolean;
  cardCls: string;
  inputCls: string;
  sectorId: string;
  handleSectorChange: (id: string) => void;
  cityFilter: "all" | "october" | "zayed";
  setCityFilter: Dispatch<SetStateAction<"all" | "october" | "zayed">>;
  selectedLocationId: string;
  setSelectedLocationId: Dispatch<SetStateAction<string>>;
  budgetEgp: number;
  setBudgetEgp: Dispatch<SetStateAction<number>>;
  areaSqm: number;
  setAreaSqm: Dispatch<SetStateAction<number>>;
  dealType: "rent" | "buy";
  setDealType: Dispatch<SetStateAction<"rent" | "buy">>;
  extraMonthlyExpensesEgp: number;
  setExtraMonthlyExpensesEgp: Dispatch<SetStateAction<number>>;
  staff: StaffRole[];
  updateStaffRow: (i: number, f: "count" | "monthlySalaryEgp", v: number) => void;
  addStaffRow: () => void;
  removeStaffRow: (i: number) => void;
  compareMode: boolean;
  setCompareMode: Dispatch<SetStateAction<boolean>>;
  activePinTarget: "A" | "B";
  setActivePinTarget: Dispatch<SetStateAction<"A" | "B">>;
  pinAId: string;
  setPinAId: Dispatch<SetStateAction<string>>;
  pinBId: string;
  setPinBId: Dispatch<SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  layers: MapLayerState;
  setLayers: Dispatch<SetStateAction<MapLayerState>>;
  aiLoading: boolean;
  aiResult: MultiAgentResponse | null;
  aiError: string;
  runMultiAgentCouncil: () => Promise<void>;
  savingStudy: boolean;
  saveBanner: string;
  savedStudies: Decision[];
  handleSaveToDatabase: () => Promise<void>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  primaryResult: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resultA: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resultB: any;
  distanceAB: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  topLocations: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  filteredSearchLocations: any[];
  roleTitles: Record<string, { ar: string; en: string; badge: string }>;
}
