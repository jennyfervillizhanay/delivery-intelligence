export interface Preferences {
  cpi_threshold?: number;
  spi_threshold?: number;
  theme: "light" | "dark" | "system";
  collapsed: boolean;
  saved_views: { name: string; filters: Filters }[];
}
export interface User {
  id: number;
  email: string;
  name: string;
  title: string;
  department: string;
  role: string;
  photo: string | null;
  preferences: Partial<Preferences>;
  permissions: string[];
}
export interface Metrics {
  bac: number;
  pv: number;
  ev: number;
  ac: number;
  cv: number;
  sv: number;
  cpi: number | null;
  spi: number | null;
  eac: number | null;
  etc: number | null;
  vac: number | null;
  tcpi: number | null;
  eac_atypical: number;
  eac_combined: number | null;
  remaining: number;
  cost_variance_pct: number | null;
  otd: number | null;
  completed: number;
  ontime: number;
  throughput: number;
  lead_time: number | null;
  cycle_time: number | null;
  milestone_rate: number | null;
  overdue: number;
  milestones: number;
  milestones_ontime: number;
  lead_distribution: number[];
  cycle_distribution: number[];
}
export interface Project extends Metrics {
  id: string;
  name: string;
  department: string;
  program: string;
  owner: string;
  status: string;
  currency: string;
  date: string;
  source: string;
  planned_pct: number | null;
  actual_pct: number | null;
}
export interface History {
  date: string;
  pv: number;
  ev: number;
  ac: number;
}
export interface Alert {
  key: string;
  project: string;
  name: string;
  metric: string;
  value: number;
  threshold: number;
  severity: string;
  date: string;
  acknowledged: boolean;
}
export interface Issue {
  batch: string;
  filename: string;
  row: number;
  kind: string;
  message: string;
  data: Record<string, string>;
}
export interface Dashboard {
  summary: Metrics;
  projects: Project[];
  history: History[];
  statuses: Record<string, number>;
  alerts: Alert[];
  quality: {
    valid: number;
    rejected: number;
    total: number;
    rate: number | null;
    synthetic_snapshots: number;
    denominator: string;
    issues: Issue[];
  };
  reference: string | null;
  currency: string;
}
export interface Filters {
  start: string;
  end: string;
  department: string;
  project: string;
  status: string;
  program: string;
  currency: string;
}
export interface Catalog {
  projects: { id: string; name: string }[];
  departments: string[];
  programs: string[];
  currencies: string[];
  statuses: string[];
}
export const defaultFilters: Filters = {
  start: "2026-01-01",
  end: "2026-12-31",
  department: "",
  project: "",
  status: "",
  program: "",
  currency: "EUR",
};
