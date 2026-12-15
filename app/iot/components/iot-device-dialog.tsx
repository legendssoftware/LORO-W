'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Box,
  Camera,
  Cog,
  Cpu,
  DoorOpen,
  Nfc,
  Radio,
  RadioTower,
  Router,
  ScanBarcode,
  Unplug,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  FormOptionPicker,
  StepFormDialog,
  formOptionIcon,
  useStepNavigation,
  type StepDefinition,
} from '@/components/step-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BranchListItem } from '@/api/types/branch';
import { getBranchDisplayLabel } from '@/api/types/branch';
import type { DeviceStatus, DeviceType, IotDevice } from '@/api/types/iot';
import {
  useCreateIotDeviceMutation,
  useDeleteIotDeviceMutation,
  useUpdateIotDeviceMutation,
} from '@/api/hooks/use-iot-devices';
import { SearchableBranchPicker } from '@/components/filters/searchable-filter-comboboxes';

const IOT_DEVICE_STEPS: StepDefinition[] = [
  { id: 'device', label: 'Device' },
  { id: 'network', label: 'Network & location' },
];

const DEVICE_STATUSES: DeviceStatus[] = [
  'online',
  'offline',
  'maintenance',
  'disconnected',
];

const DEVICE_TYPES: DeviceType[] = [
  'door_sensor',
  'camera',
  'sensor',
  'actuator',
  'controller',
  'gateway',
  'rfid',
  'nfc',
  'barcode',
  'beacon',
  'other',
];

const DEVICE_TYPE_ICONS: Record<DeviceType, typeof Cpu> = {
  door_sensor: DoorOpen,
  camera: Camera,
  sensor: Radio,
  actuator: Cog,
  controller: Cpu,
  gateway: Router,
  rfid: Nfc,
  nfc: Nfc,
  barcode: ScanBarcode,
  beacon: RadioTower,
  other: Box,
};

const DEVICE_STATUS_ICONS: Record<DeviceStatus, typeof Wifi> = {
  online: Wifi,
  offline: WifiOff,
  maintenance: Wrench,
  disconnected: Unplug,
};

function sortBranches(rows: BranchListItem[]) {
  return [...rows].sort((a, b) =>
    getBranchDisplayLabel(a).localeCompare(getBranchDisplayLabel(b))
  );
}

export function IotDeviceDialog({
  open,
  onOpenChange,
  device,
  branches,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  device: IotDevice | null;
  branches: BranchListItem[];
}) {
  const isCreate = device == null;
  const createMutation = useCreateIotDeviceMutation();
  const updateMutation = useUpdateIotDeviceMutation();
  const deleteMutation = useDeleteIotDeviceMutation();

  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const [deviceID, setDeviceID] = React.useState('');
  const [branchUid, setBranchUid] = React.useState('');
  const [deviceType, setDeviceType] = React.useState<DeviceType>('door_sensor');
  const [deviceIP, setDeviceIP] = React.useState('');
  const [devicePort, setDevicePort] = React.useState('');
  const [devicLocation, setDevicLocation] = React.useState('');
  const [deviceTag, setDeviceTag] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [currentStatus, setCurrentStatus] = React.useState<DeviceStatus>('online');

  React.useEffect(() => {
    if (!open) return;
    const sorted = sortBranches(branches);
    const defaultBranch =
      sorted.length > 0 ? String(sorted[0].uid) : '';

    if (device) {
      setDeviceID(device.deviceID);
      setBranchUid(String(device.branchUid ?? device.branchID ?? ''));
      setDeviceType(device.deviceType);
      setDeviceIP(device.deviceIP);
      setDevicePort(String(device.devicePort));
      setDevicLocation(device.devicLocation);
      setDeviceTag(device.deviceTag);
      setDisplayName(device.displayName ?? '');
      setCurrentStatus(device.currentStatus);
    } else {
      setDeviceID('');
      setBranchUid(defaultBranch);
      setDeviceType('door_sensor');
      setDeviceIP('');
      setDevicePort('');
      setDevicLocation('');
      setDeviceTag('');
      setDisplayName('');
      setCurrentStatus('online');
    }
    setDeleteOpen(false);
  }, [open, device, branches]);

  function handleClose(next: boolean) {
    if (!next && (createMutation.isPending || updateMutation.isPending)) return;
    onOpenChange(next);
  }

  function isDeviceStepValid(): boolean {
    const branchIdNum = Number(branchUid);
    if (!branchUid || !Number.isFinite(branchIdNum) || branchIdNum < 1) return false;
    if (!isCreate) return true;
    const idTrim = deviceID.trim().toUpperCase();
    return /^[A-Z0-9_-]+$/.test(idTrim) && idTrim.length >= 3;
  }

  function isNetworkStepValid(): boolean {
    if (device?.deviceID.startsWith('VIEW_') || deviceID.startsWith('VIEW_')) return true;
    const portNum = Number(devicePort);
    return Number.isFinite(portNum) && portNum >= 1 && portNum <= 65535;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isDeviceStepValid()) {
      nav.jumpTo(0);
      return;
    }
    if (!isNetworkStepValid()) {
      nav.jumpTo(1);
      return;
    }
    const portNum = Number(devicePort);
    const branchIdNum = Number(branchUid);

    if (isCreate) {
      const idTrim = deviceID.trim().toUpperCase();
      await createMutation.mutateAsync({
        branchID: branchIdNum,
        deviceID: idTrim,
        deviceType,
        deviceIP: deviceIP.trim(),
        devicePort: portNum,
        devicLocation: devicLocation.trim(),
        deviceTag: deviceTag.trim(),
        displayName: displayName.trim() || null,
        currentStatus,
      });
      handleClose(false);
      return;
    }

    if (!device) return;

    await updateMutation.mutateAsync({
      id: device.id,
      body: {
        deviceIP: deviceIP.trim(),
        devicePort: portNum,
        devicLocation: devicLocation.trim(),
        deviceTag: deviceTag.trim(),
        displayName: displayName.trim() || null,
        deviceType,
        currentStatus,
        branchID: branchIdNum,
      },
    });
    handleClose(false);
  }

  async function onConfirmDelete() {
    if (!device) return;
    await deleteMutation.mutateAsync(device.id);
    setDeleteOpen(false);
    handleClose(false);
  }

  const sortedBranches = React.useMemo(() => sortBranches(branches), [branches]);
  const busy = createMutation.isPending || updateMutation.isPending;
  const viewCamera = Boolean(device?.deviceID.startsWith('VIEW_'));
  const HeaderIcon = DEVICE_TYPE_ICONS[device?.deviceType ?? deviceType] ?? Cpu;
  const dialogTitle = viewCamera
    ? displayName.trim() ||
      getBranchDisplayLabel(device?.branch ?? undefined) ||
      device?.devicLocation ||
      'VieW camera'
    : isCreate
      ? 'Register device'
      : (device?.displayName?.trim() || device?.deviceID || 'Device');
  const nav = useStepNavigation({
    steps: IOT_DEVICE_STEPS,
    mode: isCreate ? 'create' : 'edit',
    validateStep: (index) => (index === 0 ? isDeviceStepValid() : isNetworkStepValid()),
  });
  const stepId = nav.steps[nav.step]?.id;

  return (
    <>
      <StepFormDialog
        open={open}
        onOpenChange={handleClose}
        icon={HeaderIcon}
        title={dialogTitle}
        description={
          isCreate
            ? 'Add an IoT device for your organisation. Org scope is taken from your signed-in profile.'
            : viewCamera
              ? 'VieW camera open and close for this branch.'
              : 'Update network settings, location, type, or status.'
        }
        nav={nav}
        onSubmit={(event) => void onSubmit(event)}
        isPending={busy}
        submitLabel={isCreate ? 'Create' : 'Save changes'}
        contentClassName="sm:max-w-lg"
        footerExtra={
          !isCreate ? (
            <Button
              type="button"
              variant="destructive"
              disabled={busy || deleteMutation.isPending}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </Button>
          ) : null
        }
      >
        <div className="space-y-4">
          {stepId === 'device' && (
            <>
            {!isCreate && device ? (
              <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground space-y-1">
                {viewCamera ? (
                  <>
                    <p>
                      Today entered / left:{' '}
                      <span className="font-medium text-foreground">
                        {device.analytics?.todayEnteredCount ?? 0} /{' '}
                        {device.analytics?.todayLeftCount ?? 0}
                      </span>
                    </p>
                    <p>
                      Today open:{' '}
                      <span className="font-medium text-foreground">
                        {device.analytics?.todayOpenAt
                          ? new Date(device.analytics.todayOpenAt).toLocaleString('en-ZA', {
                              timeZone: 'Africa/Johannesburg',
                            })
                          : 'No entry yet'}
                      </span>
                    </p>
                    <p>
                      Today close:{' '}
                      <span className="font-medium text-foreground">
                        {device.analytics?.todayCloseAt
                          ? new Date(device.analytics.todayCloseAt).toLocaleString('en-ZA', {
                              timeZone: 'Africa/Johannesburg',
                            })
                          : '—'}
                      </span>
                    </p>
                    <Link
                      href="/store-operations"
                      className="inline-flex text-xs font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Open store operations for this day
                    </Link>
                  </>
                ) : (
                  <p>
                    Opens / closes / total:{' '}
                    <span className="font-medium text-foreground">
                      {device.analytics?.openCount ?? 0} /{' '}
                      {device.analytics?.closeCount ?? 0} /{' '}
                      {device.analytics?.totalCount ?? 0}
                    </span>
                  </p>
                )}
                <p>Database ID: {device.id}</p>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="iot-device-id">Device ID</Label>
              <Input
                id="iot-device-id"
                value={deviceID}
                onChange={(e) => setDeviceID(e.target.value)}
                onBlur={() => setDeviceID((s) => s.trim().toUpperCase())}
                disabled={!isCreate || busy}
                placeholder="DOOR_SENSOR_MAIN_001"
                autoComplete="off"
              />
              {isCreate ? (
                <p className="text-[11px] text-muted-foreground">
                  Uppercase letters, numbers, underscores, and hyphens only (3–50 chars).
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="iot-display-name">Display name</Label>
              <Input
                id="iot-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={busy}
                placeholder={viewCamera ? 'e.g. BitDenver entrance' : 'Friendly label'}
                autoComplete="off"
              />
              {viewCamera ? (
                <p className="text-[11px] text-muted-foreground">
                  Shown on Devices and Store Ops instead of technical VieW IDs.
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Branch</Label>
              <SearchableBranchPicker
                branches={sortedBranches}
                selectedBranchId={branchUid}
                onBranchChange={setBranchUid}
                withAllOption={false}
                emptySelectionLabel="Select branch"
                triggerClassName="h-9 w-full sm:w-full max-w-none justify-between font-normal"
                searchPlaceholder="Search branches…"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Type</Label>
                <FormOptionPicker
                  value={deviceType}
                  onValueChange={(v) => setDeviceType(v as DeviceType)}
                  disabled={busy}
                  placeholder="Type"
                  options={DEVICE_TYPES.map((item) => ({
                    value: item,
                    label: item.replace(/_/g, ' '),
                    icon: formOptionIcon(DEVICE_TYPE_ICONS[item]),
                  }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <FormOptionPicker
                  value={currentStatus}
                  onValueChange={(v) => setCurrentStatus(v as DeviceStatus)}
                  disabled={busy}
                  placeholder="Status"
                  options={DEVICE_STATUSES.map((item) => ({
                    value: item,
                    label: item.replace(/_/g, ' '),
                    icon: formOptionIcon(DEVICE_STATUS_ICONS[item]),
                  }))}
                />
              </div>
            </div>

            </>
          )}
          {stepId === 'network' && (
            <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="iot-ip">IP address</Label>
                <Input
                  id="iot-ip"
                  value={deviceIP}
                  onChange={(e) => setDeviceIP(e.target.value)}
                  disabled={busy}
                  placeholder="192.168.1.100"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="iot-port">Port</Label>
                <Input
                  id="iot-port"
                  inputMode="numeric"
                  value={devicePort}
                  onChange={(e) => setDevicePort(e.target.value)}
                  disabled={busy}
                  placeholder="8080"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="iot-location">Location</Label>
              <Input
                id="iot-location"
                value={devicLocation}
                onChange={(e) => setDevicLocation(e.target.value)}
                disabled={busy}
                placeholder="Main entrance – Building A"
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="iot-tag">Tag</Label>
              <Input
                id="iot-tag"
                value={deviceTag}
                onChange={(e) => setDeviceTag(e.target.value)}
                disabled={busy}
                placeholder="front-door-access"
                autoComplete="off"
              />
            </div>

            </>
          )}
        </div>
      </StepFormDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this device?</AlertDialogTitle>
            <AlertDialogDescription>
              This soft-deletes the device record. Hardware may keep sending events until
              unregistered on the device side.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => void onConfirmDelete()}
            >
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
