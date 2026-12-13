export interface Preferences {
  alert_notifications?: boolean;
  cpi_threshold?: number;
  spi_threshold?: number;
  theme: "light" | "dark" | "system";
  collapsed: boolean;
  saved_views: { name: string; filters: Filters }[];
}
export interface User {
  id: number;
  first_name: string;
  last_name: string;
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
  health: string;
  operational_status: string;
  progress_variance: number | null;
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
  cpi: number | null;
  spi: number | null;
  otd: number | null;
  cost_variance_pct: number | null;
  period_pv: number | null;
  period_ev: number | null;
  period_ac: number | null;
  period_complete: boolean;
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
  fields?: string[];
  normalized?: Record<string, string>;
  batch: string;
  filename: string;
  row: number;
  kind: string;
  message: string;
  data: Record<string, string>;
}
export interface Dashboard {
  filters: Filters;
  simulation: boolean;
  reference_simulation: boolean;
  future_reference: boolean;
  current_date: string;
  baseline_note: string;
  summary: Metrics;
  projects: Project[];
  history: History[];
  statuses: Record<string, number>;
  alerts: Alert[];
  quality: {
    available: RecordQuality;
    duplicates: number;
    warnings: number;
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
  owner: string;
  source: string;
  cpi_min: string;
  cpi_max: string;
}
export interface Catalog {
  owners: string[];
  sources: { id: string; name: string }[];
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
  owner: "",
  source: "",
  cpi_min: "",
  cpi_max: "",
};

export interface RecordQuality {
  total: number;
  valid: number;
  rejected: number;
  rate: number | null;
  denominator: string;
  rules: Record<string, { passed: number; total: number; rate: number | null }>;
  issues: {
    entity: string;
    key: string;
    project: string;
    fields: string[];
    message: string;
  }[];
}
export interface Source {
  id: string;
  name: string;
  kind: string;
  status: string;
  records: number;
  errors: number;
  created: string;
  last_update: string | null;
  reference: string | null;
  freshness: string;
  freshness_days: number;
  origin: string;
  synthetic: boolean;
  issues?: Issue[];
  history?: { action: string; date: string }[];
  technical?: Record<string, string>;
}
