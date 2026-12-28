/** Staff travel analysis PDF — payload from GET /reports/travel-analysis and the rendered document. */

export type TravelAnalysisSummary = {
  user: string;
  vehicleLabel: string;
  fuelTypeLabel: string;
  ratedKmPerLitreLabel: string;
  branch: string;
  recordedDistanceKm: number;
  commuteDeductedKm: number;
  visits: number;
  petrolClaimCount: number;
  petrolClaimAmount: number;
  fuelLitresUsed: number;
  fuelPricePerLitre: string;
  country: string;
  region: string;
  stops: number;
  travelMin: number;
  stopMin: number;
  avgStopMin: number;
  distanceKm: number;
  fuelRefundAmount: number;
};

export type TravelAnalysisDailyRow = {
  user: string;
  date: string;
  recordedDistanceKm: number;
  commuteDeductedKm: number;
  travelMin: number;
  stopMin: number;
  /** True when a closed day had no stored or derivable travel/stop minutes. */
  minutesMissing?: boolean;
  startPlace: string;
  endPlace: string;
  country: string;
  region: string;
  fuelTypeLabel: string;
  ratedKmPerLitre: string;
  fuelPricePerLitre: string;
  fuelLitres: string;
  fuelRand: string;
  minBattery: string;
  avgBattery: string;
  distanceKm: number;
};

export type TravelAnalysisStopRow = {
  user: string;
  date: string;
  place: string;
  arrived: string;
  left: string;
  dwellMin: number;
  batteryIn: string;
  batteryOut: string;
  lat: string;
  lng: string;
};

export type TravelAnalysisPayload = {
  fromYmd: string;
  toYmd: string;
  timezone: string;
  generatedAtIso: string;
  organisationName: string;
  summary: TravelAnalysisSummary | null;
  daily: TravelAnalysisDailyRow[];
  stops: TravelAnalysisStopRow[];
  visits?: TravelAnalysisVisitRow[];
  visitCount: number;
  movingSampleCount: number;
  stoppedSampleCount: number;
};

export type TravelAnalysisArea = {
  area: string;
  stops: number;
  dwellMin: number;
  dwellSharePct: number;
};

export type TravelAnalysisDayRow = {
  date: string;
  recordedKm: number;
  billableKm: number;
  travelLabel: string;
  stopLabel: string;
  visitCount: number;
  start: string;
  end: string;
  region: string;
  fuelPrice: string;
  fuelLitres: string;
  fuelRand: string;
};

export type TravelAnalysisVisitRow = {
  date: string;
  time: string;
  client: string;
  siteName: string;
  place: string;
  method: string;
  minutes: number;
  lat: string;
  lng: string;
};

export type TravelAnalysisVisitLine = {
  date: string;
  time: string;
  client: string;
  siteName: string;
  area: string;
  method: string;
  timeLabel: string;
};

export type TravelAnalysisClientRow = {
  client: string;
  siteName: string;
  area: string;
  visits: number;
  timeLabel: string;
  whatsApp: number;
  kmFromHome: number | null;
};

export type TravelAnalysisFuelDay = {
  date: string;
  price: string;
  litres: string;
  zar: string;
};

export type TravelAnalysisDocument = {
  meta: {
    title: string;
    userName: string;
    organisationName: string;
    fromYmd: string;
    toYmd: string;
    generatedAtIso: string;
    timezone: string;
  };
  kpis: {
    billableKm: number;
    recordedKm: number;
    commuteDeductedKm: number;
    visits: number;
    stops: number;
    travelMin: number;
    stopMin: number;
    fuelLitres: number;
    fuelZar: number;
    claimsLabel: string;
    vehicle: string;
    fuelType: string;
    ratedKmPerLitre: string;
    country: string;
    region: string;
    branch: string;
  };
  vehicleBasis: {
    vehicle: string;
    fuelType: string;
    fuelGrade: string;
    ratedKmPerLitre: string;
    isFleetDefault: boolean;
    country: string;
    region: string;
  };
  days: TravelAnalysisDayRow[];
  areas: TravelAnalysisArea[];
  visits: TravelAnalysisVisitLine[];
  clients: TravelAnalysisClientRow[];
  patterns: {
    travelMin: number;
    stopMin: number;
    travelSharePct: number;
    stopSharePct: number;
    daysWithMovement: number;
    avgKmPerTravelDay: number | null;
    avgStopsPerTravelDay: number | null;
    avgTravelMinPerTravelDay: number | null;
    dwellBrief: number;
    dwellWorking: number;
    dwellLong: number;
    typicalStart: string;
    typicalEnd: string;
    movingSampleCount: number;
    stoppedSampleCount: number;
  };
  fuelDays: TravelAnalysisFuelDay[];
  fuelTotals: {
    litres: number;
    zar: number;
    daysWithFuel: number;
  };
  disclaimer: string;
};

export const TRAVEL_ANALYSIS_DISCLAIMER =
  'Figures are estimates from GPS trails, check-ins, assigned vehicle consumption, and GlobalPetrolPrices weekly national-average fuel prices (converted to rand). They are not a claim settlement, payroll figure, or guaranteed refund. Fuel cost uses the price for the country the rep travelled in; days in countries without a price show billable km with fuel blank. Billable km subtracts 20 km home-to-office commute on days with travel.';
