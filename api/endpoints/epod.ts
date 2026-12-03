import type { AxiosInstance } from 'axios';
import type {
  AcceptRoutePlanBody,
  AssignableOrder,
  CancelDeliveryBody,
  CancelRouteBody,
  CreateDeliveriesBatchBody,
  CreateDeliveriesBatchResponse,
  CreateDeliveryBody,
  DeliveryDeletedResponse,
  DeliveryDetail,
  DeliveryListQuery,
  DeliveryListResponse,
  DeliveryPdfResponse,
  DriverOption,
  EditRouteBody,
  LogInconvenienceBody,
  PlanRouteBody,
  PlannedRouteResponse,
  PublicDelivery,
  PublicRatingResponse,
  ReadyRouteBody,
  ReassignDeliveryBody,
  SleepoverRouteBody,
  SubmitDeliveryRatingBody,
} from '@/api/types/epod';

const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400';

/**
 * GET /epod/deliveries — dispatchers see the organisation, a driver only sees their own stops.
 */
export async function listDeliveries(
  client: AxiosInstance,
  query: DeliveryListQuery = {},
): Promise<DeliveryListResponse> {
  const { data } = await client.get<DeliveryListResponse>('/epod/deliveries', {
    params: {
      ...(query.date ? { date: query.date } : {}),
      ...(query.driverUid != null ? { driverUid: query.driverUid } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.kindGroup ? { kindGroup: query.kindGroup } : {}),
    },
  });
  return data ?? { deliveries: [] };
}

/** GET /epod/deliveries/:uid — includes the recorded proof once the driver has submitted. */
export async function getDelivery(client: AxiosInstance, uid: number): Promise<DeliveryDetail> {
  const { data } = await client.get<DeliveryDetail>(`/epod/deliveries/${uid}`);
  return data;
}

/** POST /epod/deliveries — assigns an ERP sales order to a truck, departure fuel, and driver. */
export async function createDelivery(
  client: AxiosInstance,
  body: CreateDeliveryBody,
): Promise<DeliveryDetail> {
  const { data } = await client.post<DeliveryDetail>('/epod/deliveries', body);
  return data;
}

/** POST /epod/deliveries/batch — assigns up to 20 ERP sales orders to one truck and route. */
export async function createDeliveriesBatch(
  client: AxiosInstance,
  body: CreateDeliveriesBatchBody,
): Promise<CreateDeliveriesBatchResponse> {
  const { data } = await client.post<CreateDeliveriesBatchResponse>('/epod/deliveries/batch', body);
  return data;
}

/** POST /epod/routes/ready — calculates the arrival window and texts each customer once. */
export async function markRouteReady(
  client: AxiosInstance,
  body: ReadyRouteBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.post<DeliveryListResponse>('/epod/routes/ready', body);
  return data ?? { deliveries: [] };
}

/** POST /epod/routes/plan — Google-optimized stop order preview (not persisted). */
export async function planRoute(
  client: AxiosInstance,
  body: PlanRouteBody,
): Promise<PlannedRouteResponse> {
  const { data } = await client.post<PlannedRouteResponse>('/epod/routes/plan', body);
  return data ?? { stops: [] };
}

/** POST /epod/routes/plan/accept — writes stopSequence; recalculates ETA when ready. */
export async function acceptRoutePlan(
  client: AxiosInstance,
  body: AcceptRoutePlanBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.post<DeliveryListResponse>('/epod/routes/plan/accept', body);
  return data ?? { deliveries: [] };
}

/** PATCH /epod/routes — manually edits route stop order and optional route metadata. */
export async function editRoute(
  client: AxiosInstance,
  body: EditRouteBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.patch<DeliveryListResponse>('/epod/routes', body);
  return data ?? { deliveries: [] };
}

/** POST /epod/routes/inconvenience — logs delay minutes on a route and refreshes ETAs. */
export async function logRouteInconvenience(
  client: AxiosInstance,
  body: LogInconvenienceBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.post<DeliveryListResponse>('/epod/routes/inconvenience', body);
  return data ?? { deliveries: [] };
}

/** POST /epod/routes/sleepover — toggles overnight sleepover tracking on a route. */
export async function setRouteSleepover(
  client: AxiosInstance,
  body: SleepoverRouteBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.post<DeliveryListResponse>('/epod/routes/sleepover', body);
  return data ?? { deliveries: [] };
}

/** POST /epod/deliveries/:uid/cancel — open stops only; requires customer or driver reason. */
export async function cancelDelivery(
  client: AxiosInstance,
  uid: number,
  body: CancelDeliveryBody,
): Promise<DeliveryDetail> {
  const { data } = await client.post<DeliveryDetail>(`/epod/deliveries/${uid}/cancel`, body);
  return data;
}

/** POST /epod/routes/cancel — cancels every open stop on a driver-day-route. */
export async function cancelRouteDeliveries(
  client: AxiosInstance,
  body: CancelRouteBody,
): Promise<DeliveryListResponse> {
  const { data } = await client.post<DeliveryListResponse>('/epod/routes/cancel', body);
  return data ?? { deliveries: [] };
}

/** POST /epod/deliveries/:uid/reactivate — restores a cancelled stop to assigned. */
export async function reactivateDelivery(
  client: AxiosInstance,
  uid: number,
): Promise<DeliveryDetail> {
  const { data } = await client.post<DeliveryDetail>(`/epod/deliveries/${uid}/reactivate`);
  return data;
}

/** DELETE /epod/deliveries/:uid — permanently removes a cancelled stop. */
export async function deleteDelivery(
  client: AxiosInstance,
  uid: number,
): Promise<DeliveryDeletedResponse> {
  const { data } = await client.delete<DeliveryDeletedResponse>(`/epod/deliveries/${uid}`);
  return data;
}

/** PATCH /epod/deliveries/:uid/reassign — moves one open invoice to another truck, driver, or route. */
export async function reassignDelivery(
  client: AxiosInstance,
  uid: number,
  body: ReassignDeliveryBody,
): Promise<DeliveryDetail> {
  const { data } = await client.patch<DeliveryDetail>(`/epod/deliveries/${uid}/reassign`, body);
  return data;
}

/** GET /epod/deliveries/:uid/pdf — returns the stored URL, generating the file when it is missing. */
export async function getDeliveryPdf(client: AxiosInstance, uid: number): Promise<DeliveryPdfResponse> {
  const { data } = await client.get<DeliveryPdfResponse>(`/epod/deliveries/${uid}/pdf`);
  return data;
}

/** GET /epod/drivers — app users whose workforce type is driver. */
export async function listDrivers(client: AxiosInstance): Promise<DriverOption[]> {
  const { data } = await client.get<DriverOption[]>('/epod/drivers');
  return Array.isArray(data) ? data : [];
}

async function readPublicJson<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  if (!res.ok) {
    const message = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body as T;
}

/** GET /epod/public/:token — customer tracking page. No login. */
export async function getPublicDelivery(token: string): Promise<PublicDelivery> {
  const res = await fetch(`${PUBLIC_API_URL}/epod/public/${encodeURIComponent(token)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  return readPublicJson<PublicDelivery>(res);
}

/** POST /epod/public/:token/rating — one score after the proof is recorded. */
export async function submitPublicDeliveryRating(
  token: string,
  body: SubmitDeliveryRatingBody,
): Promise<PublicRatingResponse> {
  const res = await fetch(`${PUBLIC_API_URL}/epod/public/${encodeURIComponent(token)}/rating`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return readPublicJson<PublicRatingResponse>(res);
}

/** GET /epod/assignable-orders — open ERP sales orders that may still be assigned. */
export async function listAssignableOrders(client: AxiosInstance): Promise<AssignableOrder[]> {
  const { data } = await client.get<AssignableOrder[]>('/epod/assignable-orders');
  return Array.isArray(data) ? data : [];
}
