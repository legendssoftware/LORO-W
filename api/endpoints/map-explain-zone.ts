import type { AxiosInstance } from 'axios';

export type ExplainZonePayload = {
  kind: 'catchment' | 'greenfield';
  title: string;
  rank?: number;
  radiusKm?: number;
  competitorCount?: number;
  clientCount?: number;
  addressablePoolZAR?: number;
  potentialLowZAR?: number;
  potentialHighZAR?: number;
  simulatedMonthlyZAR?: number;
  actualMonthlyZAR?: number | null;
  actualMonthLabel?: string | null;
  competitionLabel?: string;
  competitorNames?: string[];
  monthsToMature?: number | null;
  /** Branch trading open date (YYYY-MM-DD). */
  openingDate?: string | null;
  monthsOpen?: number | null;
  periodLabel?: string | null;
  periodStatus?: 'green' | 'yellow' | 'red' | 'neutral';
  periodExpectedZAR?: number | null;
};

export type ExplainZoneResponse = {
  explanation: string;
  source: 'ai' | 'fallback';
  challengeQuestions?: string[];
};

/** POST /map/explain-zone — critical LLM (or fallback) challenge for a simulation zone. */
export async function explainMapZone(
  client: AxiosInstance,
  payload: ExplainZonePayload,
): Promise<ExplainZoneResponse> {
  const { data } = await client.post<ExplainZoneResponse>(
    '/map/explain-zone',
    payload,
  );
  return data;
}
