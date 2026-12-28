export type AssetCategory = 'IT_EQUIPMENT' | 'VEHICLE' | 'OFFICE' | 'OTHER';

export type VehicleSizeClass =
  | 'compact'
  | 'sedan'
  | 'suv'
  | 'bakkie'
  | 'van'
  | 'truck'
  | 'other';

export type FuelType = 'petrol' | 'diesel';

export type VehicleDesignation =
  | 'local_delivery'
  | 'hauling'
  | 'cross_border'
  | 'inter_branch'
  | 'collection'
  | 'other';

export const VEHICLE_DESIGNATION_LABELS: Record<VehicleDesignation, string> = {
  local_delivery: 'Local delivery',
  hauling: 'Hauling',
  cross_border: 'Cross-border',
  inter_branch: 'Inter-branch',
  collection: 'Collection',
  other: 'Other',
};

/** Who an asset belongs to: 'organisation' (company asset, transferable), 'user' (owned by one user), or null (not classified). */
export type AssetOwnershipType = 'organisation' | 'user' | null;

export interface AssetRecord {
  uid: number;
  /** Ownership marker used by asset transfer. Missing or null means not classified, so not transferable. */
  ownershipType?: AssetOwnershipType;
  category?: AssetCategory;
  displayName?: string | null;
  brand: string;
  serialNumber: string;
  modelNumber: string;
  modelYear?: number | null;
  vehicleSizeClass?: VehicleSizeClass | null;
  fuelType?: FuelType | null;
  ratedKmPerLitre?: number | null;
  tankCapacityLitres?: number | null;
  /** Rated payload capacity in kilograms (delivery trucks). */
  tonnageKg?: number | null;
  /** Operational designation for fleet vehicles (local_delivery, hauling, cross_border, etc.). */
  vehicleDesignation?: VehicleDesignation | null;
  /** Unladen / tare weight in kg. */
  tareWeightKg?: number | null;
  /** Gross vehicle mass (GVM) in kg. */
  grossVehicleMassKg?: number | null;
  /** Usable cargo deck volume in cubic metres. */
  cargoVolumeM3?: number | null;
  /** Maximum standard pallets. */
  maxPalletCapacity?: number | null;
  /** Number of axles. */
  axleCount?: number | null;
  registrationPlate?: string | null;
  purchaseDate?: string;
  hasInsurance?: boolean;
  insuranceProvider?: string | null;
  insuranceExpiryDate?: string | null;
  ownerClerkUserId?: string | null;
  owner?: {
    uid?: number;
    name?: string;
    surname?: string;
    email?: string;
    clerkUserId?: string;
    photoURL?: string | null;
    avatar?: string | null;
  } | null;
  branch?: {
    uid?: number;
    name?: string;
    alias?: string | null;
  } | null;
}

export interface AssetItemResponse {
  message: string;
  asset: AssetRecord;
}

export interface CreateAssetPayload {
  category?: AssetCategory;
  displayName?: string;
  brand: string;
  serialNumber: string;
  modelNumber: string;
  modelYear?: number;
  vehicleSizeClass?: VehicleSizeClass;
  fuelType?: FuelType;
  ratedKmPerLitre?: number;
  tankCapacityLitres?: number;
  tonnageKg?: number;
  vehicleDesignation?: VehicleDesignation;
  tareWeightKg?: number;
  grossVehicleMassKg?: number;
  cargoVolumeM3?: number;
  maxPalletCapacity?: number;
  axleCount?: number;
  registrationPlate?: string;
  purchaseDate: string;
  hasInsurance: boolean;
  insuranceProvider?: string;
  insuranceExpiryDate?: string;
  owner: { uid: string };
  branch: { uid: number };
}

export interface AssetListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AssetListParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  ownerUid?: number;
  branchUid?: number;
  startDate?: string;
  endDate?: string;
}

export interface AssetsByUserResponse {
  message: string;
  assets: AssetRecord[] | null;
  meta?: AssetListMeta;
}

export interface AssetsListResponse {
  message: string;
  assets: AssetRecord[] | null;
  meta?: AssetListMeta;
}

export interface CreateAssetResponse {
  message: string;
  asset: AssetRecord;
}

export type UpdateAssetPayload = Partial<
  Omit<CreateAssetPayload, 'owner' | 'branch'>
> & {
  owner?: { uid: string };
  branch?: { uid: number };
};

export interface UpdateAssetResponse {
  message: string;
}

export interface DeleteAssetResponse {
  message: string;
}

/** One completed asset transfer, as returned by the transfer history endpoints. */
export interface AssetTransferRecord {
  uid: number;
  assetUid: number;
  assetName?: string | null;
  fromUserUid: number | null;
  fromUserName: string | null;
  toUserUid: number;
  toUserName: string | null;
  transferredByUserUid: number | null;
  transferredByName: string | null;
  reason: string | null;
  source: string;
  createdAt: string;
  notifications?: {
    emailFrom: string | null;
    emailTo: string | null;
    whatsappFrom: string | null;
    whatsappTo: string | null;
  };
}

/** POST /assets/:ref/transfer body. toUserUid is the numeric user id of the new holder. */
export interface TransferAssetPayload {
  toUserUid: number;
  reason?: string;
}

/** POST /assets/:ref/transfer response. */
export interface TransferAssetResponse {
  message: string;
  asset: AssetRecord;
  transfer: AssetTransferRecord;
}

/** PATCH /assets/:ref/ownership response. */
export interface SetAssetOwnershipResponse {
  message: string;
  asset: AssetRecord;
}

/** History endpoints response. */
export interface AssetTransferHistoryResponse {
  message: string;
  transfers: AssetTransferRecord[];
}

