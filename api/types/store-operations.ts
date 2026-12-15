export interface StoreOperationsKpi {
  key: string;
  label: string;
  percent: number | null;
}

export interface StoreOperationsAlert {
  branchUid: number;
  branchName: string;
  title: string;
  detail: string;
  severity: 'warning' | 'danger';
}

export interface StoreOperationsStore {
  branchUid: number;
  name: string;
  alias?: string | null;
  country: string;
  region: string;
  scheduledOpen: string | null;
  scheduledClose: string | null;
  actualOpen: string | null;
  actualClose: string | null;
  /** Camera / VieW open HH:mm (same as actualOpen when VieW is source of truth). */
  cameraOpen?: string | null;
  cameraClose?: string | null;
  /** Staff app open HH:mm. */
  appOpen?: string | null;
  /** Staff app close HH:mm. */
  appClose?: string | null;
  /** VieW camera times are source of truth when the branch is mapped. */
  openCloseSource?: 'view' | 'staff' | null;
  /** VieW branch id when this store is camera-mapped. */
  viewBranchId?: string | null;
  /** Human-readable camera source (e.g. VieW camera · BitDenver). */
  cameraSourceLabel?: string | null;
  /** Camera openedAt ISO. */
  cameraOpenedAt?: string | null;
  /** Camera closedAt ISO. */
  cameraClosedAt?: string | null;
  /** Store timezone for HH:mm formatting. */
  timezone?: string | null;
  /** Minutes camera open is after scheduled open (negative = early). */
  openDeltaMinutes?: number | null;
  /** Opener attendance check-in HH:mm. */
  shiftStart?: string | null;
  /** Minutes store open is after shift start (negative = opened before clock-in). */
  shiftOpenDeltaMinutes?: number | null;
  status: string;
  openedLate: boolean;
  checklistPercent: number;
}

export interface StoreOperationsMapPoint {
  branchUid: number;
  name: string;
  lat: number;
  lng: number;
  status: string;
}

export interface StoreOperationsDashboard {
  date: string;
  summary: {
    totalStores: number;
    openedOnTime: number;
    openedOnTimePercent: number | null;
    lateOpenings: number;
    latePercent: number | null;
    missedOpenings: number;
    closedOnTime: number;
    closedOnTimePercent: number | null;
    checklistsCompleted: number;
    checklistsPercent: number | null;
  };
  stores: StoreOperationsStore[];
  kpis: StoreOperationsKpi[];
  alerts: StoreOperationsAlert[];
  map: StoreOperationsMapPoint[];
  filters: {
    countries: string[];
    regions: string[];
  };
  country?: string;
  region?: string;
}

export interface ViewDayEventSnapshot {
  id: string;
  capturedAt: string | null;
  imageUrl: string | null;
  width: number | null;
  height: number | null;
}

export interface ViewDayEvent {
  id: string;
  type: string;
  occurredAt: string;
  confidence: number | null;
  personIdentified: boolean;
  personName: string | null;
  faceSimilarityScore: number | null;
  snapshot: ViewDayEventSnapshot | null;
}

export interface StoreViewDayDetail {
  date: string;
  branchUid: number;
  branchName: string;
  alias: string | null;
  viewBranchId: string | null;
  viewBranchName: string | null;
  timezone: string | null;
  scheduledOpen: string | null;
  scheduledClose: string | null;
  cameraOpen: string | null;
  cameraClose: string | null;
  cameraOpenedAt: string | null;
  cameraClosedAt: string | null;
  appOpen: string | null;
  appClose: string | null;
  openCloseSource: 'view' | 'staff' | null;
  cameraSourceLabel: string | null;
  openDeltaMinutes: number | null;
  status: string;
  openedLate: boolean;
  checklistPercent: number;
  enteredCount: number | null;
  leftCount: number | null;
  enrolledPeopleCount: number;
  anyPersonIdentified: boolean;
  openEvent: ViewDayEvent | null;
  closeEvent: ViewDayEvent | null;
  recentEvents: ViewDayEvent[];
  cameras: string[];
}

export interface StoreOperationsDashboardQuery {
  date?: string;
  country?: string;
  region?: string;
}

export type StockTakeLineStatus = 'outstanding' | 'matched' | 'recount' | 'needs_approval' | 'escalated';
export type StockTakeBranchStatus = 'empty' | 'not_started' | 'in_progress' | 'completed' | 'needs_approval' | 'escalated';

export interface StockTakeAttempt {
  sequence: number;
  label: string;
  quantity: number;
  deltaFromPrevious: number | null;
  countedBy?: string | null;
  countedAt?: string | null;
}

export interface StockTakeMetrics {
  productCount: number;
  categoryCount: number;
  counted: number;
  outstanding: number;
  matched: number;
  recounts: number;
  discrepancies: number;
  needsApproval: number;
  escalated: number;
  shortageUnits: number;
  surplusUnits: number;
  completionPercent: number | null;
}

export interface StockTakeLine {
  productUid: number;
  name: string;
  sku: string;
  description: string | null;
  unit: string | null;
  categoryKey: string;
  category: string;
  systemQuantity: number;
  countedQuantity: number | null;
  finalQuantity: number | null;
  variance: number | null;
  variancePercent: number | null;
  attemptCount: number;
  status: StockTakeLineStatus;
  attempts: StockTakeAttempt[];
  countedBy?: string | null;
  countedAt: string | null;
  fourthCountReplacedThird: boolean;
  /** True when the SKU was on yesterday's tax invoices and should be counted first. */
  soldYesterday?: boolean;
}

export interface StockTakeCategory extends StockTakeMetrics {
  key: string;
  label: string;
  lines: StockTakeLine[];
}

export interface StockTakeBranch extends StockTakeMetrics {
  branchUid: number;
  name: string;
  alias: string | null;
  ref: string | null;
  country: string;
  region: string;
  cycleIndex: 1 | 2 | 3;
  status: StockTakeBranchStatus;
  countedBy: string | null;
  sessionStatus: 'in_progress' | 'completed' | null;
  startedAt: string | null;
  lastCountedAt: string | null;
  categories: StockTakeCategory[];
}

export interface StockTakeAttentionItem {
  branchUid: number;
  branchName: string;
  category: string;
  productUid: number;
  name: string;
  sku: string;
  variance: number;
  attemptCount: number;
  status: StockTakeLineStatus;
}

export interface StockTakeManagement {
  date: string;
  cycleIndex: 1 | 2 | 3;
  limitations: string[];
  summary: StockTakeMetrics & { branchCount: number };
  branches: StockTakeBranch[];
  largestDiscrepancies: StockTakeAttentionItem[];
}

export interface StockTakeManagementQuery {
  date?: string;
  cycle?: 1 | 2 | 3;
}
