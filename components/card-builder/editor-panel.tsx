'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CARD_FONTS, CARD_PATTERNS, LINK_PLATFORMS, type DigitalCardView } from '@/api/types/card-builder';
import { designForTemplate } from '@/components/card-builder/card-templates';
import { cn } from '@/lib/utils';

const SECTIONS = [
  'Personal information',
  'Social media',
  'Design & appearance',
  'Profile & background',
  'Contact buttons',
  'Additional information',
] as const;

const PERSONAL_FIELDS = [
  ['full_name', 'Full name'],
  ['job_title', 'Job title'],
  ['company', 'Company'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['address', 'Address'],
] as const;

const PALETTE = ['#05d96a', '#293f38', '#283c5c', '#654a46', '#202020', '#8B5CF6'] as const;

interface EditorPanelProps {
  card: DigitalCardView;
  section: string;
  setSection: (section: string) => void;
  update: (recipe: (current: DigitalCardView) => void) => void;
  onUpload: (kind: 'profile' | 'company_logo' | 'background', file: File) => void;
}

function fieldValue(card: DigitalCardView, type: string): string {
  return card.fields.find((item) => item.fieldType === type)?.value ?? '';
}

function setField(card: DigitalCardView, type: string, value: string): void {
  const field = card.fields.find((item) => item.fieldType === type);
  if (field) {
    field.value = value;
    return;
  }
  card.fields.push({
    uid: 0,
    fieldType: type,
    label: type,
    value,
    sortOrder: card.fields.length,
    isVisible: true,
  });
}

function move<T>(items: T[], index: number, direction: number): void {
  const next = index + direction;
  if (next < 0 || next >= items.length) return;
  const current = items[index];
  items[index] = items[next];
  items[next] = current;
}

/** Left-hand editor. Sections match the CardCraft builder; controls write the LORO card draft. */
export function EditorPanel({ card, section, setSection, update, onUpload }: EditorPanelProps) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-border bg-card lg:w-80 lg:border-r">
      <div className="px-5 py-6">
        <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground">YOUR CARD</p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Card details</h1>
        <p className="mt-1 text-xs text-muted-foreground">Make it yours, down to the details.</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border-t border-border">
        {SECTIONS.map((name, index) => {
          const open = section === name;
          return (
            <div key={name} className="border-b border-border">
              <button
                type="button"
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium"
                aria-expanded={open}
                onClick={() => setSection(open ? '' : name)}
              >
                <span className="flex items-center gap-3">
                  <span className="text-[10px] text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
                  {name}
                </span>
                <ChevronDown size={16} className={cn('text-muted-foreground transition-transform', open && 'rotate-180')} />
              </button>
              {open ? (
                <div className="flex flex-col gap-3 px-5 pb-5">
                  {index === 0 ? <PersonalSection card={card} update={update} onUpload={onUpload} /> : null}
                  {index === 1 ? <SocialSection card={card} update={update} /> : null}
                  {index === 2 ? <DesignSection card={card} update={update} /> : null}
                  {index === 3 ? <ImageSection card={card} update={update} onUpload={onUpload} /> : null}
                  {index === 4 ? <ActionSection card={card} update={update} /> : null}
                  {index === 5 ? <ExtraSection card={card} update={update} /> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function PersonalSection({ card, update, onUpload }: Pick<EditorPanelProps, 'card' | 'update' | 'onUpload'>) {
  return (
    <>
      <UploadField label="Profile photo" src={card.assets.profile} onFile={(file) => onUpload('profile', file)} />
      <div className="space-y-1.5">
        <Label htmlFor="card-name">Card name</Label>
        <Input id="card-name" value={card.name} onChange={(event) => update((draft) => { draft.name = event.target.value; })} />
      </div>
      {PERSONAL_FIELDS.map(([type, label]) => (
        <div key={type} className="space-y-1.5">
          <Label htmlFor={type}>{label}</Label>
          <Input id={type} value={fieldValue(card, type)} onChange={(event) => update((draft) => setField(draft, type, event.target.value))} />
        </div>
      ))}
      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" value={fieldValue(card, 'bio')} onChange={(event) => update((draft) => setField(draft, 'bio', event.target.value))} />
      </div>
    </>
  );
}

function SocialSection({ card, update }: Pick<EditorPanelProps, 'card' | 'update'>) {
  return (
    <>
      <p className="text-xs text-muted-foreground">Add the places people can find you.</p>
      {card.links.map((link, index) => (
        <div key={`${link.uid}-${index}`} className="space-y-2 rounded-md border border-border p-2">
          <div className="flex gap-1">
            <select
              className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm"
              aria-label="Social platform"
              value={link.platform}
              onChange={(event) => update((draft) => { draft.links[index].platform = event.target.value; })}
            >
              {LINK_PLATFORMS.map((platform) => (
                <option key={platform} value={platform}>{platform}</option>
              ))}
            </select>
            <IconButton label="Move social link up" onClick={() => update((draft) => move(draft.links, index, -1))}><ArrowUp size={14} /></IconButton>
            <IconButton label="Move social link down" onClick={() => update((draft) => move(draft.links, index, 1))}><ArrowDown size={14} /></IconButton>
            <IconButton label="Remove social link" onClick={() => update((draft) => { draft.links.splice(index, 1); })}><Trash2 size={14} /></IconButton>
          </div>
          <Input
            aria-label={`${link.platform} URL`}
            value={link.url}
            onChange={(event) => update((draft) => { draft.links[index].url = event.target.value; })}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() => update((draft) => {
          draft.links.push({ uid: 0, platform: 'linkedin', label: 'LinkedIn', url: 'https://', sortOrder: draft.links.length });
        })}
      >
        <Plus size={15} /> Add social link
      </Button>
    </>
  );
}

function DesignSection({ card, update }: Pick<EditorPanelProps, 'card' | 'update'>) {
  const design = card.design;
  const fontValue = CARD_FONTS.includes(design.fontFamily as (typeof CARD_FONTS)[number])
    ? design.fontFamily
    : 'Urbanist';

  return (
    <>
      <p className="text-xs text-muted-foreground">Set the tone for the selected template.</p>
      <div className="flex flex-wrap gap-2.5">
        {PALETTE.map((color) => {
          const selected = design.primaryColor.toLowerCase() === color.toLowerCase();
          return (
            <button
              key={color}
              type="button"
              aria-label={`Use ${color} as the primary colour`}
              aria-pressed={selected}
              className={cn(
                'size-9 rounded-full shadow-sm transition-transform',
                selected ? 'scale-110 ring-2 ring-primary ring-offset-2 ring-offset-background' : 'ring-1 ring-border hover:scale-105',
              )}
              style={{ background: color }}
              onClick={() => update((draft) => { draft.design.primaryColor = color; })}
            />
          );
        })}
      </div>
      <div className="flex flex-col gap-2">
        {(
          [
            ['primaryColor', 'Primary'],
            ['secondaryColor', 'Secondary'],
            ['backgroundColor', 'Background'],
            ['textColor', 'Text'],
            ['accentColor', 'Accent'],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5"
            htmlFor={`design-${key}`}
          >
            <span className="text-xs font-medium text-muted-foreground">{label} colour</span>
            <span className="flex items-center gap-2.5">
              <span className="relative size-9 overflow-hidden rounded-md shadow-sm ring-1 ring-border">
                <span className="absolute inset-0" style={{ background: design[key] }} aria-hidden />
                <input
                  id={`design-${key}`}
                  type="color"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  value={design[key]}
                  onChange={(event) => update((draft) => { draft.design[key] = event.target.value; })}
                />
              </span>
              <span className="min-w-[4.75rem] font-mono text-[11px] uppercase tracking-wide text-foreground">
                {design[key]}
              </span>
            </span>
          </label>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="font">Typography</Label>
        <select
          id="font"
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          value={fontValue}
          onChange={(event) => update((draft) => { draft.design.fontFamily = event.target.value; })}
        >
          {CARD_FONTS.map((font) => (
            <option key={font} value={font}>
              {font === 'Urbanist' ? 'Urbanist (app font)' : font}
            </option>
          ))}
        </select>
      </div>
      <RangeField label="Font size" value={Math.min(18, Math.max(12, design.fontSize))} min={12} max={18} onChange={(value) => update((draft) => { draft.design.fontSize = value; })} />
      <RangeField label="Border radius" value={design.radius} min={0} max={32} onChange={(value) => update((draft) => { draft.design.radius = value; })} />
      <RangeField label="Shadow intensity" value={design.shadow} min={0} max={30} onChange={(value) => update((draft) => { draft.design.shadow = value; })} />
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          if (window.confirm('Reset this template to its original design?')) {
            update((draft) => { draft.design = designForTemplate(draft.design.layout, draft.design); });
          }
        }}
      >
        <RotateCcw size={14} /> Reset design
      </Button>
    </>
  );
}

function ImageSection({ card, update, onUpload }: Pick<EditorPanelProps, 'card' | 'update' | 'onUpload'>) {
  return (
    <>
      <UploadField label="Profile photo" src={card.assets.profile} onFile={(file) => onUpload('profile', file)} />
      <UploadField label="Company logo" src={card.assets.companyLogo} onFile={(file) => onUpload('company_logo', file)} />
      <UploadField label="Background image" src={card.assets.background} onFile={(file) => onUpload('background', file)} />
      <div className="space-y-1.5">
        <Label htmlFor="pattern">Background pattern</Label>
        <select
          id="pattern"
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          value={card.design.pattern}
          onChange={(event) => update((draft) => { draft.design.pattern = event.target.value; })}
        >
          {CARD_PATTERNS.map((pattern) => <option key={pattern} value={pattern}>{pattern}</option>)}
        </select>
      </div>
      <RangeField
        label="Image position"
        value={card.design.backgroundPosition}
        min={0}
        max={100}
        onChange={(value) => update((draft) => { draft.design.backgroundPosition = value; })}
      />
    </>
  );
}

function ActionSection({ card, update }: Pick<EditorPanelProps, 'card' | 'update'>) {
  return (
    <>
      <p className="text-xs text-muted-foreground">Choose what people can do from your card.</p>
      {card.design.actions.map((action, index) => (
        <div key={action.id} className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={action.enabled}
              onChange={(event) => update((draft) => {
                draft.design.actions[index].enabled = event.target.checked;
                if (action.id === 'save') draft.design.showSaveContact = event.target.checked;
              })}
            />
            {action.label}
          </label>
          <div className="flex">
            <IconButton label={`Move ${action.label} up`} onClick={() => update((draft) => move(draft.design.actions, index, -1))}><ArrowUp size={14} /></IconButton>
            <IconButton label={`Move ${action.label} down`} onClick={() => update((draft) => move(draft.design.actions, index, 1))}><ArrowDown size={14} /></IconButton>
          </div>
        </div>
      ))}
    </>
  );
}

function ExtraSection({ card, update }: Pick<EditorPanelProps, 'card' | 'update'>) {
  const companyWebsite = fieldValue(card, 'website');
  return (
    <>
      <div className="space-y-1.5">
        <Label>Business hours</Label>
        <p className="text-sm text-foreground">{card.extras.hours.trim() || 'Set in organisation settings'}</p>
      </div>
      <div className="space-y-1.5">
        <Label>Company website</Label>
        <p className="text-sm text-foreground">{companyWebsite || 'Set in organisation settings'}</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="company-description">Company description</Label>
        <Textarea id="company-description" value={card.extras.companyDescription} onChange={(event) => update((draft) => { draft.extras.companyDescription = event.target.value; })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="services">Services</Label>
        <Textarea id="services" value={card.extras.services} onChange={(event) => update((draft) => { draft.extras.services = event.target.value; })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="extra-link">Additional link</Label>
        <Input id="extra-link" value={card.extras.extraLink} onChange={(event) => update((draft) => { draft.extras.extraLink = event.target.value; })} />
      </div>
    </>
  );
}

function RangeField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="flex flex-col gap-2 text-xs font-medium text-muted-foreground">
      <span className="flex justify-between">{label} <b className="font-normal">{value}</b></span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon-sm" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}

function UploadField({ label, src, onFile }: { label: string; src: string | null; onFile: (file: File) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-dashed border-border p-2">
      <div className="flex min-w-0 items-center gap-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-10 rounded-md object-cover" />
        ) : (
          <span className="grid size-10 place-items-center rounded-md bg-muted text-[10px] text-muted-foreground">IMG</span>
        )}
        <span className="min-w-0">
          <strong className="block truncate text-xs">{label}</strong>
          <small className="text-[10px] text-muted-foreground">PNG, JPG or WEBP</small>
        </span>
      </div>
      <Label className="cursor-pointer rounded-md border border-border px-2 py-1 text-[11px] font-medium">
        Upload
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFile(file);
            event.target.value = '';
          }}
        />
      </Label>
    </div>
  );
}
