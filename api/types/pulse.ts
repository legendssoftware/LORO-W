export type PulsePeriod = 'morning' | 'evening';
export type PulseMood = 'excellent' | 'good' | 'okay' | 'stressed' | 'not_feeling_well';
export type PulseTalkTo = 'none' | 'manager' | 'hr' | 'regional_manager' | 'confidential';
export type PulseContactStatus = 'resolved' | 'unresolved';

export interface PulseSubmitBody {
  period: PulsePeriod;
  mood: PulseMood;
  contributors?: string[];
  talkTo?: PulseTalkTo;
  followUpRequested?: boolean;
  comments?: string;
  localDate?: string;
  attendanceUid?: number;
}

export interface SavePulseContactFeedbackBody {
  ownerUid: number;
  status: PulseContactStatus;
  comment: string;
  date?: string;
}

export interface PulseContactFeedback {
  status: PulseContactStatus;
  comment: string;
}

export interface PulseContactFeedbackResponse extends PulseContactFeedback {
  ownerUid: number;
  localDate: string;
}

export interface PulseSubmitResponse {
  uid: number;
  period: PulsePeriod;
  mood: PulseMood;
  score: number;
  localDate: string;
  talkTo: PulseTalkTo;
  followUpRequested: boolean;
  xpAwarded: boolean;
}

export interface PulseMeResponse {
  date: string;
  morningSubmitted: boolean;
  eveningSubmitted: boolean;
  morningMood: PulseMood | null;
  eveningMood: PulseMood | null;
}

export interface PulseKpis {
  employeesCheckedIn: number;
  morningMoodScore: number | null;
  eveningMoodScore: number | null;
  dailyChange: number | null;
  supportRequests: number;
  highRiskEmployees: number;
  burnoutRisk: 'Low' | 'Medium' | 'High';
}

export interface PulseBranchRow {
  branchUid: number | null;
  branchName: string;
  morningScore: number | null;
  eveningScore: number | null;
  trend: 'up' | 'down' | 'flat';
  countryCode: string | null;
}

export interface PulseNamedPerson {
  ownerUid: number;
  name: string;
  photoUrl: string | null;
  branchName: string | null;
  countryCode: string | null;
  morningMood: PulseMood | null;
  eveningMood: PulseMood | null;
  talkTo: PulseTalkTo;
  followUpRequested: boolean;
  contributors: string[];
  comments: string | null;
  riskReason?: 'declining_streak' | 'day_drop' | 'support';
  contactFeedback: PulseContactFeedback | null;
}

export interface PulsePersonDay {
  date: string;
  morningMood: PulseMood | null;
  eveningMood: PulseMood | null;
  morningScore: number | null;
  eveningScore: number | null;
}

export interface PulsePersonHistory {
  ownerUid: number;
  name: string;
  photoUrl: string | null;
  branchUid: number | null;
  branchName: string | null;
  countryCode: string | null;
  morningScore: number | null;
  eveningScore: number | null;
  days: PulsePersonDay[];
}

export interface PulsePeopleResponse {
  from: string;
  to: string;
  people: PulsePersonHistory[];
}

export interface PulseDailyResponse {
  date: string;
  kpis: PulseKpis;
  branches: PulseBranchRow[];
  supportQueue: PulseNamedPerson[];
  highRisk: PulseNamedPerson[];
  confidentialSupportCount: number;
}

export interface PulseInsightItem {
  severity: 'positive' | 'attention' | 'action';
  title: string;
  detail: string;
}

export interface PulseInsightsResponse {
  from: string;
  to: string;
  source: 'gemini' | 'deterministic';
  items: PulseInsightItem[];
  disclaimer: string;
}

export interface PulseIndex {
  label: string;
  value: number;
  unit: string;
}

export interface PulseExecutiveResponse {
  from: string;
  to: string;
  indices: PulseIndex[];
}

export interface PulseCorrelationRow {
  id: string;
  finding: string;
  deltaPct: number | null;
  association: string;
  n: number;
  window: string;
  confidence: 'low' | 'medium' | 'high';
  sourceLabel: string;
}

export interface PulseCorrelationsResponse {
  from: string;
  to: string;
  findings: PulseCorrelationRow[];
}

export interface PulseTrendPoint {
  date: string;
  morningScore: number | null;
  eveningScore: number | null;
  responses: number;
  lowMoodCount: number;
}

export interface PulseContributorDriver {
  contributor: string;
  count: number;
  avgScore: number;
  lowMoodSharePct: number;
}

export interface PulseDayOfWeekPoint {
  day: string;
  avgScore: number | null;
  responses: number;
}

export interface PulseWhyHypothesis {
  severity: 'positive' | 'attention' | 'action';
  title: string;
  detail: string;
  evidenceCount: number;
}

export interface PulseTrendsResponse {
  from: string;
  to: string;
  source: 'gemini' | 'deterministic';
  series: PulseTrendPoint[];
  contributors: PulseContributorDriver[];
  dayOfWeek: PulseDayOfWeekPoint[];
  why: PulseWhyHypothesis[];
  disclaimer: string;
}
