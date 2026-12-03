import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowUp,
  Award,
  Badge,
  Banknote,
  BarChart3,
  Barcode,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Calculator,
  Calendar,
  CalendarDays,
  Camera,
  Car,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock,
  Cloud,
  Code,
  Cog,
  Coins,
  Contact,
  Cpu,
  Crown,
  DoorOpen,
  FileEdit,
  FileSignature,
  FileText,
  FlaskConical,
  Gauge,
  GraduationCap,
  Handshake,
  HardHat,
  Headset,
  HeartPulse,
  Hourglass,
  IdCard,
  Kanban,
  KeyRound,
  Landmark,
  Layers,
  LayoutGrid,
  Leaf,
  Library,
  LifeBuoy,
  Loader2,
  Mail,
  MapPin,
  MapPinned,
  Megaphone,
  MessageCircle,
  Minus,
  Monitor,
  Newspaper,
  Nfc,
  Package,
  PackageCheck,
  Palette,
  PartyPopper,
  PauseCircle,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  Radio,
  Route,
  Router,
  Scale,
  ScanLine,
  Search,
  Server,
  Shield,
  ShieldCheck,
  ShieldOff,
  Siren,
  Smartphone,
  Star,
  Store,
  Target,
  Thermometer,
  Timer,
  ToggleRight,
  Truck,
  Type,
  Unplug,
  User,
  UserCheck,
  UserRound,
  UserX,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { APPROVAL_TYPE_GROUPS } from '@/lib/approval-type-groups';
import { cn } from '@/lib/utils';
import { getCountryFlag, normalizeCountryToken } from '@/lib/utils/country-flags';

/** Icon plus Tailwind color for one filter option. */
export type FilterGlyph = {
  Icon: LucideIcon;
  className: string;
};

export type FilterGlyphKind =
  | 'workforce'
  | 'iot-status'
  | 'iot-type'
  | 'activity'
  | 'client-category'
  | 'asset'
  | 'lead'
  | 'priority'
  | 'role'
  | 'approval'
  | 'delivery'
  | 'project'
  | 'call-direction'
  | 'leave'
  | 'warning'
  | 'warning-severity'
  | 'news'
  | 'document'
  | 'product-source'
  | 'price'
  | 'category'
  | 'quotation'
  | 'sort'
  | 'currency';

const TONES = [
  'text-violet-500',
  'text-blue-500',
  'text-sky-500',
  'text-cyan-500',
  'text-teal-500',
  'text-emerald-600',
  'text-green-600',
  'text-lime-600',
  'text-amber-500',
  'text-orange-500',
  'text-red-600',
  'text-rose-500',
  'text-pink-500',
  'text-fuchsia-500',
  'text-indigo-500',
  'text-slate-500',
] as const;

const PALETTE: FilterGlyph[] = [
  { Icon: Badge, className: TONES[0] },
  { Icon: IdCard, className: TONES[1] },
  { Icon: Headset, className: TONES[2] },
  { Icon: HardHat, className: TONES[3] },
  { Icon: MapPinned, className: TONES[4] },
  { Icon: Building2, className: TONES[5] },
  { Icon: Truck, className: TONES[6] },
  { Icon: Phone, className: TONES[7] },
  { Icon: Mail, className: TONES[8] },
  { Icon: Star, className: TONES[9] },
  { Icon: Award, className: TONES[10] },
  { Icon: KeyRound, className: TONES[11] },
  { Icon: GraduationCap, className: TONES[12] },
  { Icon: HeartPulse, className: TONES[13] },
  { Icon: Leaf, className: TONES[14] },
  { Icon: FlaskConical, className: TONES[15] },
];

function glyphKey(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function hashIndex(key: string): number {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Stable distinct glyph for a value that is not in an explicit map. */
export function paletteGlyph(index: number): FilterGlyph {
  const safe = ((index % PALETTE.length) + PALETTE.length) % PALETTE.length;
  return PALETTE[safe] ?? PALETTE[0];
}

const WORKFORCE: Record<string, FilterGlyph> = {
  __none__: { Icon: UserX, className: 'text-muted-foreground' },
  unassigned: { Icon: UserX, className: 'text-muted-foreground' },
  none: { Icon: UserX, className: 'text-muted-foreground' },
  client: { Icon: UserRound, className: 'text-sky-500' },
  driver: { Icon: Car, className: 'text-amber-500' },
  external_sales: { Icon: Store, className: 'text-violet-500' },
  general_worker: { Icon: HardHat, className: 'text-orange-500' },
  internal_sales: { Icon: Headset, className: 'text-blue-500' },
  internal_employee: { Icon: IdCard, className: 'text-slate-500' },
  field_employee: { Icon: MapPinned, className: 'text-emerald-600' },
  management: { Icon: Crown, className: 'text-violet-600' },
  support_admin: { Icon: LifeBuoy, className: 'text-cyan-500' },
  security: { Icon: Shield, className: 'text-red-600' },
  maintenance: { Icon: Wrench, className: 'text-amber-600' },
  event_planner: { Icon: CalendarDays, className: 'text-pink-500' },
  marketing: { Icon: Megaphone, className: 'text-fuchsia-500' },
  hr: { Icon: Contact, className: 'text-teal-500' },
  finance: { Icon: Landmark, className: 'text-green-600' },
  accounting: { Icon: Calculator, className: 'text-emerald-500' },
  legal: { Icon: Scale, className: 'text-indigo-500' },
  operations: { Icon: Cog, className: 'text-slate-600' },
  it: { Icon: Monitor, className: 'text-blue-600' },
  development: { Icon: Code, className: 'text-violet-500' },
  design: { Icon: Palette, className: 'text-pink-500' },
};

const IOT_STATUS: Record<string, FilterGlyph> = {
  online: { Icon: Wifi, className: 'text-green-600' },
  offline: { Icon: WifiOff, className: 'text-red-600' },
  maintenance: { Icon: Wrench, className: 'text-amber-500' },
  disconnected: { Icon: Unplug, className: 'text-orange-600' },
};

const IOT_TYPE: Record<string, FilterGlyph> = {
  door_sensor: { Icon: DoorOpen, className: 'text-amber-500' },
  camera: { Icon: Camera, className: 'text-violet-500' },
  sensor: { Icon: Thermometer, className: 'text-sky-500' },
  actuator: { Icon: ToggleRight, className: 'text-orange-500' },
  controller: { Icon: Cpu, className: 'text-blue-500' },
  gateway: { Icon: Router, className: 'text-indigo-500' },
  rfid: { Icon: ScanLine, className: 'text-teal-500' },
  nfc: { Icon: Nfc, className: 'text-emerald-500' },
  barcode: { Icon: Barcode, className: 'text-slate-500' },
  beacon: { Icon: Radio, className: 'text-cyan-500' },
  other: { Icon: Package, className: 'text-muted-foreground' },
};

const ACTIVITY: Record<string, FilterGlyph> = {
  all: { Icon: Layers, className: 'text-muted-foreground' },
  physical: { Icon: MapPin, className: 'text-violet-500' },
  telephone: { Icon: Smartphone, className: 'text-blue-500' },
  whatsapp: { Icon: MessageCircle, className: 'text-green-600' },
  email: { Icon: Mail, className: 'text-sky-500' },
  landline: { Icon: Phone, className: 'text-slate-500' },
};

const CLIENT_CATEGORY: Record<string, FilterGlyph> = {
  enterprise: { Icon: Building2, className: 'text-violet-500' },
  sme: { Icon: Store, className: 'text-blue-500' },
  contract: { Icon: FileSignature, className: 'text-amber-500' },
  individual: { Icon: UserRound, className: 'text-emerald-500' },
};

const ASSET: Record<string, FilterGlyph> = {
  it_equipment: { Icon: Monitor, className: 'text-blue-500' },
  vehicle: { Icon: Car, className: 'text-amber-500' },
  office: { Icon: Building, className: 'text-violet-500' },
  other: { Icon: Package, className: 'text-muted-foreground' },
};

const LEAD: Record<string, FilterGlyph> = {
  website: { Icon: Layers, className: 'text-blue-500' },
  referral: { Icon: Contact, className: 'text-violet-500' },
  cold_call: { Icon: Phone, className: 'text-amber-500' },
  social_media: { Icon: MessageCircle, className: 'text-pink-500' },
  email_campaign: { Icon: Mail, className: 'text-sky-500' },
  trade_show: { Icon: Store, className: 'text-orange-500' },
  advertising: { Icon: Megaphone, className: 'text-fuchsia-500' },
  other: { Icon: CircleDot, className: 'text-muted-foreground' },
  hot: { Icon: AlertCircle, className: 'text-red-600' },
  warm: { Icon: AlertCircle, className: 'text-orange-500' },
  cold: { Icon: AlertCircle, className: 'text-sky-500' },
  frozen: { Icon: AlertCircle, className: 'text-blue-500' },
  critical: { Icon: AlertCircle, className: 'text-red-600' },
  high: { Icon: ArrowUp, className: 'text-orange-500' },
  medium: { Icon: Minus, className: 'text-amber-500' },
  low: { Icon: ArrowDown, className: 'text-blue-500' },
  import: { Icon: FileText, className: 'text-blue-500' },
  manual: { Icon: UserRound, className: 'text-violet-500' },
};

const PRIORITY: Record<string, FilterGlyph> = {
  all: { Icon: LayoutGrid, className: 'text-muted-foreground' },
  low: { Icon: ArrowDown, className: 'text-blue-500' },
  medium: { Icon: Minus, className: 'text-amber-500' },
  high: { Icon: ArrowUp, className: 'text-orange-500' },
  urgent: { Icon: AlertCircle, className: 'text-red-600' },
  critical: { Icon: AlertCircle, className: 'text-red-600' },
};

const DELIVERY: Record<string, FilterGlyph> = {
  assigned: { Icon: ClipboardList, className: 'text-blue-500' },
  in_progress: { Icon: Truck, className: 'text-amber-500' },
  recorded: { Icon: CheckCircle2, className: 'text-green-600' },
  cancelled: { Icon: ShieldOff, className: 'text-red-600' },
};

const PROJECT: Record<string, FilterGlyph> = {
  planning: { Icon: FileEdit, className: 'text-blue-500' },
  in_progress: { Icon: Loader2, className: 'text-amber-500' },
  on_hold: { Icon: PauseCircle, className: 'text-orange-500' },
  completed: { Icon: CheckCircle2, className: 'text-green-600' },
  cancelled: { Icon: ShieldOff, className: 'text-red-600' },
};

const CALL_DIRECTION: Record<string, FilterGlyph> = {
  inbound: { Icon: PhoneIncoming, className: 'text-emerald-500' },
  outbound: { Icon: PhoneOutgoing, className: 'text-blue-500' },
};

const LEAVE: Record<string, FilterGlyph> = {
  pending: { Icon: Hourglass, className: 'text-amber-500' },
  approved: { Icon: CheckCircle2, className: 'text-green-600' },
  rejected: { Icon: ShieldOff, className: 'text-red-600' },
  cancelled_by_user: { Icon: UserX, className: 'text-orange-500' },
  cancelled_by_admin: { Icon: Shield, className: 'text-rose-500' },
  taken: { Icon: CalendarDays, className: 'text-violet-500' },
  partially_taken: { Icon: Timer, className: 'text-sky-500' },
};

const WARNING: Record<string, FilterGlyph> = {
  active: { Icon: AlertTriangle, className: 'text-amber-500' },
  expired: { Icon: Clock, className: 'text-slate-500' },
  revoked: { Icon: ShieldOff, className: 'text-red-600' },
};

const WARNING_SEVERITY: Record<string, FilterGlyph> = {
  low: { Icon: ArrowDown, className: 'text-blue-500' },
  medium: { Icon: Minus, className: 'text-amber-500' },
  high: { Icon: AlertTriangle, className: 'text-red-600' },
};

const NEWS: Record<string, FilterGlyph> = {
  news: { Icon: Newspaper, className: 'text-blue-500' },
  event: { Icon: Calendar, className: 'text-violet-500' },
  announcement: { Icon: Type, className: 'text-amber-500' },
};

const DOCUMENT: Record<string, FilterGlyph> = {
  all: { Icon: Layers, className: 'text-muted-foreground' },
  library: { Icon: Library, className: 'text-violet-500' },
  bucket: { Icon: Cloud, className: 'text-sky-500' },
};

const PRODUCT_SOURCE: Record<string, FilterGlyph> = {
  all: { Icon: Layers, className: 'text-muted-foreground' },
  erp: { Icon: Monitor, className: 'text-red-600' },
  loro: { Icon: Smartphone, className: 'text-violet-500' },
};

const PRICE: Record<string, FilterGlyph> = {
  all: { Icon: Coins, className: 'text-muted-foreground' },
  '0_100': { Icon: Coins, className: 'text-emerald-500' },
  '100_500': { Icon: Coins, className: 'text-teal-500' },
  '500_2000': { Icon: Coins, className: 'text-sky-500' },
  '2000_10000': { Icon: Banknote, className: 'text-blue-500' },
  '10000+': { Icon: Landmark, className: 'text-violet-500' },
};

const QUOTATION: Record<string, FilterGlyph> = {
  draft: { Icon: FileEdit, className: 'text-slate-500' },
  pending_internal: { Icon: Clock, className: 'text-amber-500' },
  pending_client: { Icon: UserCheck, className: 'text-sky-500' },
  negotiation: { Icon: Handshake, className: 'text-violet-500' },
  approved: { Icon: CheckCircle2, className: 'text-green-600' },
  rejected: { Icon: ShieldOff, className: 'text-red-600' },
  sourcing: { Icon: Search, className: 'text-cyan-500' },
  packing: { Icon: Package, className: 'text-orange-500' },
  in_fulfillment: { Icon: PackageCheck, className: 'text-blue-500' },
  paid: { Icon: Banknote, className: 'text-emerald-600' },
  outfordelivery: { Icon: Truck, className: 'text-amber-600' },
  delivered: { Icon: CheckCircle2, className: 'text-green-600' },
  returned: { Icon: Route, className: 'text-rose-500' },
  completed: { Icon: Star, className: 'text-violet-500' },
  cancelled: { Icon: ShieldOff, className: 'text-red-600' },
  postponed: { Icon: CalendarDays, className: 'text-orange-500' },
  inprogress: { Icon: Loader2, className: 'text-amber-500' },
  pending: { Icon: Hourglass, className: 'text-amber-500' },
};

const SORT: Record<string, FilterGlyph> = {
  name: { Icon: ArrowDownWideNarrow, className: 'text-slate-500' },
  achievement: { Icon: Target, className: 'text-violet-500' },
  sales: { Icon: Banknote, className: 'text-green-600' },
  quotations: { Icon: FileText, className: 'text-blue-500' },
  calls: { Icon: Phone, className: 'text-sky-500' },
  visits: { Icon: MapPin, className: 'text-emerald-500' },
  leads: { Icon: Star, className: 'text-amber-500' },
  hours: { Icon: Clock, className: 'text-indigo-500' },
  travel: { Icon: Route, className: 'text-orange-500' },
  productivity: { Icon: Gauge, className: 'text-teal-500' },
  policy: { Icon: BookOpen, className: 'text-rose-500' },
};

const CURRENCY: Record<string, FilterGlyph> = {
  set: { Icon: Target, className: 'text-violet-500' },
  branch: { Icon: Building2, className: 'text-blue-500' },
  zar: { Icon: Banknote, className: 'text-green-600' },
};

const ROLE: Record<string, FilterGlyph> = {
  __none__: { Icon: UserX, className: 'text-muted-foreground' },
  unassigned: { Icon: UserX, className: 'text-muted-foreground' },
  none: { Icon: UserX, className: 'text-muted-foreground' },
  admin: { Icon: Shield, className: 'text-violet-600' },
  owner: { Icon: Crown, className: 'text-amber-500' },
  manager: { Icon: Briefcase, className: 'text-blue-500' },
  supervisor: { Icon: ClipboardList, className: 'text-indigo-500' },
  user: { Icon: User, className: 'text-slate-500' },
  member: { Icon: UserRound, className: 'text-sky-500' },
  hr: { Icon: Contact, className: 'text-teal-500' },
  finance: { Icon: Landmark, className: 'text-green-600' },
  accountant: { Icon: Calculator, className: 'text-emerald-500' },
  accounting: { Icon: Calculator, className: 'text-emerald-500' },
  driver: { Icon: Car, className: 'text-amber-500' },
  sales: { Icon: Store, className: 'text-violet-500' },
  technician: { Icon: Wrench, className: 'text-orange-500' },
  security: { Icon: ShieldCheck, className: 'text-red-600' },
  it: { Icon: Monitor, className: 'text-blue-600' },
  developer: { Icon: Code, className: 'text-violet-500' },
  development: { Icon: Code, className: 'text-violet-500' },
  designer: { Icon: Palette, className: 'text-pink-500' },
  design: { Icon: Palette, className: 'text-pink-500' },
  marketing: { Icon: Megaphone, className: 'text-fuchsia-500' },
  legal: { Icon: Scale, className: 'text-indigo-500' },
  operations: { Icon: Cog, className: 'text-slate-600' },
  support: { Icon: LifeBuoy, className: 'text-cyan-500' },
};

const APPROVAL_GROUP_ICON: Record<string, LucideIcon> = {
  common: Star,
  hr: Contact,
  financial: FileText,
  client: Handshake,
  access: KeyRound,
  operations: Cog,
  system: Server,
  healthcare: HeartPulse,
  education: GraduationCap,
  compliance: Scale,
  projects: Kanban,
  banking: Landmark,
  facilities: Building,
  supply_chain: Truck,
  marketing: Megaphone,
  research: FlaskConical,
  environment: Leaf,
  events: PartyPopper,
  awards: Award,
  emergency: Siren,
  other: CircleDot,
};

const APPROVAL_TYPE_META = new Map<string, { groupId: string; index: number }>();
for (const group of APPROVAL_TYPE_GROUPS) {
  group.types.forEach((type, index) => {
    if (!APPROVAL_TYPE_META.has(type.value)) {
      APPROVAL_TYPE_META.set(type.value, { groupId: group.id, index });
    }
  });
}

function lookup(map: Record<string, FilterGlyph>, value: string): FilterGlyph | null {
  return map[glyphKey(value)] ?? null;
}

function approvalGlyph(value: string): FilterGlyph {
  const meta = APPROVAL_TYPE_META.get(glyphKey(value)) ?? APPROVAL_TYPE_META.get(value);
  const groupId = meta?.groupId ?? 'other';
  const index = meta?.index ?? hashIndex(glyphKey(value));
  return {
    Icon: APPROVAL_GROUP_ICON[groupId] ?? CircleDot,
    className: TONES[index % TONES.length] ?? TONES[0],
  };
}

function roleGlyph(value: string, index: number): FilterGlyph {
  return lookup(ROLE, value) ?? paletteGlyph(index);
}

/**
 * Icon and color for a categorical filter value.
 * Pass `kind` so values that exist in more than one menu (maintenance, other) stay distinct.
 */
export function filterGlyph(value: string, kind: FilterGlyphKind, index = 0): FilterGlyph {
  switch (kind) {
    case 'workforce':
      return lookup(WORKFORCE, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'iot-status':
      return lookup(IOT_STATUS, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'iot-type':
      return lookup(IOT_TYPE, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'activity':
      return lookup(ACTIVITY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'client-category':
      return lookup(CLIENT_CATEGORY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'asset':
      return lookup(ASSET, value) ?? { Icon: Package, className: 'text-muted-foreground' };
    case 'lead':
      return lookup(LEAD, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'priority':
      return lookup(PRIORITY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'role':
      return roleGlyph(value, index);
    case 'approval':
      return approvalGlyph(value);
    case 'delivery':
      return lookup(DELIVERY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'project':
      return lookup(PROJECT, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'call-direction':
      return lookup(CALL_DIRECTION, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'leave':
      return lookup(LEAVE, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'warning':
      return lookup(WARNING, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'warning-severity':
      return lookup(WARNING_SEVERITY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'news':
      return lookup(NEWS, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'document':
      return lookup(DOCUMENT, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'product-source':
      return lookup(PRODUCT_SOURCE, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'price':
      return lookup(PRICE, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'category':
      return paletteGlyph(index || hashIndex(glyphKey(value)));
    case 'quotation':
      return lookup(QUOTATION, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'sort':
      return lookup(SORT, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    case 'currency':
      return lookup(CURRENCY, value) ?? paletteGlyph(hashIndex(glyphKey(value)));
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

/** Tailwind color for a glyph, for options that already have their own icon. */
export function filterGlyphClass(value: string, kind: FilterGlyphKind, index = 0): string {
  return filterGlyph(value, kind, index).className;
}

/** Rendered filter glyph. */
export function filterGlyphNode(value: string, kind: FilterGlyphKind, index = 0): ReactNode {
  const glyph = filterGlyph(value, kind, index);
  const Icon = glyph.Icon;
  return <Icon className={cn('size-4 shrink-0', glyph.className)} aria-hidden />;
}

/**
 * Flag emoji when the value is a known operating country.
 * Unknown labels return null so they do not become a globe or a default flag.
 */
export function knownCountryFlag(value: string): string | null {
  const canon = normalizeCountryToken(value);
  if (!canon) return null;
  const info = getCountryFlag(canon);
  if (info.name === 'Other' || info.flag === '🌍') return null;
  return info.flag;
}

/** Leading flag for a known country. */
export function countryFlagNode(value: string): ReactNode | null {
  const flag = knownCountryFlag(value);
  if (!flag) return null;
  return (
    <span className="shrink-0 text-base leading-none" aria-hidden>
      {flag}
    </span>
  );
}

/** Flag for a known country, or a map pin when the label is not a country. */
export function countryOrPlaceNode(value: string): ReactNode {
  return countryFlagNode(value) ?? <MapPin className="size-4 shrink-0 text-sky-500" aria-hidden />;
}

/** Neutral globe used only for an “All countries” choice. */
export function allCountriesFlagNode(): ReactNode {
  return (
    <span className="shrink-0 text-base leading-none" aria-hidden>
      🌍
    </span>
  );
}

/** Drop a leading flag emoji so a row does not show the same flag twice. */
export function labelWithoutLeadingFlag(label: string, flag?: string | null): string {
  const trimmed = label.trim();
  if (flag && trimmed.startsWith(flag)) return trimmed.slice(flag.length).trim();
  return trimmed.replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '');
}
