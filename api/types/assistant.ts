export type AssistantRole = 'user' | 'assistant';

export type AssistantHistoryTurn = {
  role: AssistantRole;
  content: string;
};

export type AssistantTable = {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
};

export type AssistantChartKind = 'bar' | 'radial' | 'line';

export type AssistantChart = {
  kind: AssistantChartKind;
  title: string;
  unit?: string;
  points: Array<{ label: string; value: number }>;
};

export type AssistantChatRequest = {
  message: string;
  history?: AssistantHistoryTurn[];
  pagePath?: string;
};

export type AssistantChatResponse = {
  reportDraftId: string;
  title: string;
  question: string;
  markdown: string;
  tables: AssistantTable[];
  chart: AssistantChart | null;
  sources: string[];
  generatedAtIso: string;
  /** True when the question or candidate reply was refused by the safety rules. */
  refused?: boolean;
};

export type AssistantDeliveryChannel = 'email' | 'whatsapp';

export type AssistantDeliverRequest = {
  reportDraftId: string;
  channels: AssistantDeliveryChannel[];
};

export type AssistantChannelResult = {
  sent: boolean;
  error?: string;
};

export type AssistantDeliverResponse = {
  email?: AssistantChannelResult;
  whatsapp?: AssistantChannelResult;
  pdfUrl: string | null;
};
