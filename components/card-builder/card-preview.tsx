'use client';

import type { CSSProperties } from 'react';
import {
  Briefcase,
  CalendarDays,
  Droplets,
  Globe,
  Hash,
  IdCard,
  Mail,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Phone,
  Power,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  UserRoundPlus,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { CardEmployeeView, DigitalCardView } from '@/api/types/card-builder';
import { publicQrUrl, publicVcardUrl } from '@/api/endpoints/card-builder';
import styles from './card-preview.module.css';

const fontFamily: Record<string, string> = {
  Urbanist: 'var(--font-sans)',
  Sans: 'var(--font-sans)',
  Serif: 'var(--font-serif), Georgia, serif',
  Mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};

const actionIcons = {
  save: UserRoundPlus,
  call: Phone,
  email: Mail,
  whatsapp: MessageCircle,
  website: Globe,
  share: Share2,
} as const;

const socialTones: Record<string, string> = {
  linkedin: '#0A66C2',
  instagram: '#E1306C',
  facebook: '#1877F2',
  x: '#111111',
  whatsapp: '#25D366',
  wechat: '#07C160',
  telegram: '#229ED9',
  youtube: '#FF0000',
  tiktok: '#111111',
  github: '#24292F',
};

const layoutClass: Record<string, string | undefined> = {
  standard: styles.layoutStandard,
};

interface CardPreviewProps {
  card: DigitalCardView;
  compact?: boolean;
  shareUrl?: string;
  device?: 'mobile' | 'desktop';
  /** Accepted for callers. Save Contact is not part of the card. */
  publicView?: boolean;
  /** Slightly wider mobile frame for the published cards list. */
  spacious?: boolean;
}

function followLink(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function fieldValue(card: DigitalCardView, type: string): string {
  const field = card.fields.find((item) => item.fieldType === type && item.isVisible !== false);
  return field?.value?.trim() ?? '';
}

/** Live preview uses the card's configured links only — no hard-coded defaults. */
function cardSocials(card: DigitalCardView): DigitalCardView['links'] {
  return [...card.links].sort((a, b) => a.sortOrder - b.sortOrder);
}

function actionEnabled(card: DigitalCardView, id: string): boolean {
  return card.design.actions.find((action) => action.id === id)?.enabled === true;
}

function safeLink(url: string): string {
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : `https://${url}`;
}

/** Card face shows the host only: no https:// prefix and no trailing slash. */
function displayWebsite(value: string): string {
  return value.trim().replace(/^https:\/\//i, '').replace(/\/+$/, '');
}

const POSTAL_CODE = /^\d{4,}$/;

function titleCasePlace(value: string): string {
  return value
    .split(/\s+/)
    .map((word) => {
      if (!word || /^\d/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/** Street, suburb / City, Province / Country, postal — matches the Standard card layout. */
function formatCardAddressLines(address: string): string[] {
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return [];

  const postalIndex = parts.findIndex((part) => POSTAL_CODE.test(part));
  const postal = postalIndex >= 0 ? parts[postalIndex] : '';
  const rest = parts.filter((_, index) => index !== postalIndex);

  if (rest.length >= 5) {
    const [street, suburb, city, state, ...tail] = rest;
    const country = tail[tail.length - 1] ?? '';
    return [
      `${street}, ${suburb},`,
      `${titleCasePlace(city)}, ${titleCasePlace(state)},`,
      [titleCasePlace(country), postal].filter(Boolean).join(', '),
    ];
  }

  if (rest.length === 4) {
    const [street, city, state, country] = rest;
    return [
      `${street},`,
      `${titleCasePlace(city)}, ${titleCasePlace(state)},`,
      [titleCasePlace(country), postal].filter(Boolean).join(', '),
    ];
  }

  if (rest.length === 3) {
    const [street, city, state] = rest;
    return [`${street},`, `${titleCasePlace(city)}, ${titleCasePlace(state)},`, postal].filter(Boolean);
  }

  return [parts.map((part, index) => (index < 2 || POSTAL_CODE.test(part) ? part : titleCasePlace(part))).join(', ')];
}

function SocialGlyph({ platform }: { platform: string }) {
  const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, 'aria-hidden': true as const };
  if (platform === 'linkedin') {
    return <svg {...common}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>;
  }
  if (platform === 'instagram') {
    return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
  }
  if (platform === 'x') {
    return <svg {...common}><path d="M4 4l16 16M20 4L4 20" /></svg>;
  }
  if (platform === 'facebook') return <MessageCircle size={16} aria-hidden />;
  if (platform === 'whatsapp') return <MessageCircle size={16} aria-hidden />;
  if (platform === 'wechat') return <MessagesSquare size={16} aria-hidden />;
  if (platform === 'telegram') return <Send size={16} aria-hidden />;
  if (platform === 'github') return <Globe size={16} aria-hidden />;
  return <Globe size={16} aria-hidden />;
}

/** Renders one of the seven templates from the saved card design. */
export function CardPreview({ card, compact = false, shareUrl, device = 'mobile', spacious = false }: CardPreviewProps) {
  const name = fieldValue(card, 'full_name') || card.name;
  const title = fieldValue(card, 'job_title');
  const company = fieldValue(card, 'company');
  const phone = fieldValue(card, 'phone');
  const email = fieldValue(card, 'email');
  const website = fieldValue(card, 'website');
  const address = fieldValue(card, 'address');
  const bio = fieldValue(card, 'bio');
  const design = card.design;
  const layout = 'standard';
  // Cap at 18px (max editor zoom) so typography cannot blow past the card frame.
  const scale = design.fontSize > 40
    ? design.fontSize / 100
    : Math.min(18, Math.max(design.fontSize, 12)) / 16;
  const actions = design.actions.filter((action) => action.enabled && action.id !== 'save');
  const patternClass = design.pattern === 'Lines' ? styles.patternLines : design.pattern === 'Dots' ? styles.patternDots : '';
  const coverImage = card.assets.background
    ? { backgroundImage: `url(${card.assets.background})`, backgroundPosition: `center ${design.backgroundPosition}%`, backgroundSize: 'cover' }
    : undefined;

  const style = {
    '--card-primary': design.primaryColor,
    '--card-secondary': design.secondaryColor,
    '--card-bg': design.backgroundColor,
    '--card-text': design.textColor,
    '--card-accent': design.accentColor,
    '--card-radius': `${design.radius}px`,
    '--card-shadow': design.shadow ? `0 ${design.shadow}px ${design.shadow * 2}px rgb(25 40 32 / 0.12)` : 'none',
    '--card-scale': String(scale),
    fontFamily: fontFamily[design.fontFamily] ?? fontFamily.Sans,
  } as CSSProperties;

  const open = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const runAction = async (id: string) => {
    if (id === 'save') {
      followLink(publicVcardUrl(card.slug));
      return;
    }
    if (id === 'call' && phone) {
      followLink(`tel:${phone}`);
      return;
    }
    if (id === 'email' && email) {
      followLink(`mailto:${email}`);
      return;
    }
    if (id === 'whatsapp' && phone) {
      open(`https://wa.me/${phone.replace(/\D/g, '')}`);
      return;
    }
    if (id === 'website' && website) {
      open(safeLink(website));
      return;
    }
    if (id === 'share') {
      const url = shareUrl || card.publicUrl;
      if (navigator.share) await navigator.share({ title: name, url });
      else await navigator.clipboard.writeText(url);
      return;
    }
    if (id === 'badge') {
      open(shareUrl || card.publicUrl);
    }
  };

  const shell = `${styles.card} ${layoutClass[layout] ?? ''} ${compact ? styles.compact : ''} ${device === 'desktop' ? styles.wide : ''} ${spacious ? styles.spacious : ''}`;

  if (layout === 'standard') {
    return (
      <StandardCard
        card={card}
        name={name}
        title={title}
        company={company}
        phone={phone}
        email={email}
        website={website}
        address={address}
        bio={bio}
        patternClass={patternClass}
        coverImage={coverImage}
        className={shell}
        style={style}
        device={device}
        onAction={(id) => void runAction(id)}
      />
    );
  }

  const contacts = [
    { icon: Mail, label: 'EMAIL', value: email },
    { icon: Phone, label: 'PHONE', value: phone },
    { icon: Globe, label: 'WEBSITE', value: website },
    { icon: MapPin, label: 'LOCATION', value: address },
  ].filter((item) => item.value);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '•';

  return (
    <motion.article key={layout} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className={shell} style={style}>
      <div className={`${styles.cover} ${patternClass}`} style={coverImage}>
        <div className={styles.mark}>
          {card.assets.companyLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.assets.companyLogo} alt={`${company || 'Company'} logo`} />
          ) : (
            <>
              <span className={styles.markSymbol}>*</span>
              {(company || 'Card').toUpperCase()}
            </>
          )}
        </div>
        <span className={styles.coverIndex}>LET&apos;S CONNECT</span>
      </div>
      <div className={styles.inner}>
        <div className={styles.profileLine}>
          {card.assets.profile ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.photo} src={card.assets.profile} alt={name} />
          ) : (
            <span className={`${styles.photo} ${styles.photoFallback}`} aria-hidden>{initials}</span>
          )}
          <span className={styles.star} aria-hidden>*</span>
        </div>
        <div className={styles.identity}>
          <div className={styles.eyebrow}>LET&apos;S CONNECT <span>↗</span></div>
          <h2>{name}</h2>
          <p className={styles.role}>{title} {title && company ? <span>·</span> : null} {company}</p>
          {bio ? <p className={styles.description}>{bio}</p> : null}
        </div>
        <div className={styles.actions}>
          {actions.map((action) => {
            const Icon = actionIcons[action.id] ?? Globe;
            return (
              <button type="button" key={action.id} className={action.id === 'save' ? styles.primaryAction : undefined} aria-label={action.label} onClick={() => void runAction(action.id)}>
                <Icon size={16} />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
        {contacts.length > 0 ? (
          <div className={styles.details}>
            {contacts.map(({ icon: Icon, label, value }) => (
              <div className={styles.detail} key={label}>
                <span className={styles.detailIcon}><Icon size={15} /></span>
                <span className={styles.detailCopy}><small>{label}</small><strong>{value}</strong></span>
                <ArrowMark />
              </div>
            ))}
          </div>
        ) : null}
        <SocialRow card={card} />
      </div>
    </motion.article>
  );
}

function ArrowMark() {
  return <span className={styles.detailArrow} aria-hidden>↗</span>;
}

function SocialRow({ card }: { card: DigitalCardView }) {
  return (
    <div className={styles.bottom}>
      <span>FIND ME ON</span>
      <div>
        {cardSocials(card).map((link, index) => {
          const label = link.label || link.platform;
          if (!link.url.trim()) {
            return (
              <span key={`${link.uid}-${index}`} aria-label={label}>
                <SocialGlyph platform={link.platform} />
              </span>
            );
          }
          return (
            <a key={`${link.uid}-${index}`} href={safeLink(link.url)} target="_blank" rel="noreferrer" aria-label={label}>
              <SocialGlyph platform={link.platform} />
            </a>
          );
        })}
      </div>
    </div>
  );
}

function StandardSocials({ card }: { card: DigitalCardView }) {
  const links = cardSocials(card);
  if (links.length === 0) return null;

  return (
    <div className={styles.socials}>
      <p>Share via</p>
      <div>
        {links.map((link, index) => {
          const label = link.label || link.platform;
          const tone = { '--social': socialTones[link.platform] ?? '#05d96a' } as CSSProperties;
          const body = (
            <>
              <SocialGlyph platform={link.platform} />
              <span>{label}</span>
            </>
          );
          if (!link.url.trim()) {
            return (
              <span key={`${link.uid}-${index}`} aria-label={label} style={tone}>
                {body}
              </span>
            );
          }
          return (
            <a key={`${link.uid}-${index}`} href={safeLink(link.url)} target="_blank" rel="noreferrer" aria-label={label} style={tone}>
              {body}
            </a>
          );
        })}
      </div>
    </div>
  );
}

const EMPLOYEE_FACTS: readonly {
  key: keyof CardEmployeeView;
  label: string;
  icon: typeof Briefcase;
  accent?: boolean;
}[] = [
  { key: 'division', label: 'Division', icon: Briefcase },
  { key: 'employeeNumber', label: 'Employee Number', icon: Hash },
  { key: 'dateOfEmployment', label: 'Date of Employment', icon: CalendarDays },
  { key: 'yearsOfService', label: 'Years of Service', icon: RefreshCw, accent: true },
  { key: 'bloodType', label: 'Blood Type', icon: Droplets },
  { key: 'employmentStatus', label: 'Employment Status', icon: Power, accent: true },
];

function EmployeePanel({ card }: { card: DigitalCardView }) {
  const employee = card.employee;
  const facts = EMPLOYEE_FACTS.map((fact) => ({
    ...fact,
    value:
      fact.key === 'bloodType'
        ? employee?.[fact.key]?.trim() || 'N/A'
        : employee?.[fact.key]?.trim() ?? '',
  })).filter((fact) => fact.value);
  const qrSrc = card.qrDataUrl?.trim() || publicQrUrl(card.slug);
  const orgName = employee?.organisationName?.trim();

  if (facts.length === 0 && !card.slug) return null;

  return (
    <div className={styles.employee}>
      {facts.length > 0 ? (
        <dl className={styles.employeeFacts}>
          {facts.map((fact) => {
            const Icon = fact.icon;
            return (
              <div className={styles.employeeFact} key={fact.key}>
                <span className={styles.employeeIcon}><Icon size={12} aria-hidden /></span>
                <dt>{fact.label}:</dt>
                <dd>
                  {fact.accent ? <span className={styles.employeePill}>{fact.value}</span> : fact.value}
                  {fact.key === 'yearsOfService' && employee?.yearsSince ? (
                    <small>{employee.yearsSince}</small>
                  ) : null}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
      <span className={styles.employeeDivider} aria-hidden />
      <div className={styles.employeeQr}>
        <div className={styles.qrFrame}>
          <span /><span /><span /><span />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrSrc} alt={`QR code for ${card.name}`} />
          {card.assets.companyLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.qrMark} src={card.assets.companyLogo} alt="" />
          ) : null}
        </div>
        <p>
          <ShieldCheck size={11} aria-hidden />
          Verify Employee
        </p>
        <small>{orgName || 'Legend Systems HR'}</small>
      </div>
    </div>
  );
}

function StandardCard({
  card, name, title, company, phone, email, website, address, bio, patternClass, coverImage, className, style, device, onAction,
}: {
  card: DigitalCardView;
  name: string;
  title: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  bio: string;
  patternClass: string;
  coverImage: CSSProperties | undefined;
  className: string;
  style: CSSProperties;
  device: 'mobile' | 'desktop';
  onAction: (id: string) => void;
}) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || (company.replace(/\s+/g, '') || 'Card').slice(0, 2).toUpperCase();
  const addressLines = formatCardAddressLines(address);
  const branchName = card.branchName?.trim() ?? '';
  const isDesktop = device === 'desktop';
  const showShare = actionEnabled(card, 'share');
  const showSave = actionEnabled(card, 'save');
  const showShareBar = showShare || showSave;
  const quickActions = card.design.actions.filter(
    (action) => action.enabled && (action.id === 'call' || action.id === 'email' || action.id === 'whatsapp' || action.id === 'website'),
  );
  const extras = card.extras;
  const hasExtras = Boolean(
    extras.hours?.trim()
    || extras.companyDescription?.trim()
    || extras.services?.trim()
    || extras.extraLink?.trim(),
  );
  const contacts = [
    { icon: Phone, value: phone },
    { icon: Mail, value: email },
    { icon: Globe, value: displayWebsite(website) },
  ].filter((item) => item.value);

  return (
    <motion.article key="standard" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className={className} style={style}>
      <div className={`${styles.corners} ${patternClass}`} style={coverImage} aria-hidden>
        <svg className={styles.cornersArt} viewBox="0 0 168 124" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={`corner-green-${card.uid}`} x1="100%" y1="0%" x2="0%" y2="80%">
              <stop offset="0%" stopColor="color-mix(in srgb, var(--card-primary) 70%, #000)" />
              <stop offset="40%" stopColor="var(--card-primary)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--card-primary) 55%, #fff)" />
            </linearGradient>
            <linearGradient id={`corner-green-inner-${card.uid}`} x1="100%" y1="20%" x2="0%" y2="90%">
              <stop offset="0%" stopColor="var(--card-primary)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--card-primary) 40%, #fff)" />
            </linearGradient>
            <linearGradient id={`corner-dark-${card.uid}`} x1="100%" y1="0%" x2="0%" y2="90%">
              <stop offset="0%" stopColor="#4a4a4a" />
              <stop offset="50%" stopColor="#1c1c1c" />
              <stop offset="100%" stopColor="#0a0a0a" />
            </linearGradient>
          </defs>
          {/* A. Primary green triangle — two long edges meet at a sharp left tip. */}
          <path fill={`url(#corner-green-${card.uid})`} d="M4 92 L168 0 L168 58 Z" />
          {/* B. Secondary lighter green triangle nested along the bottom edge. */}
          <path fill={`url(#corner-green-inner-${card.uid})`} d="M22 88 L168 50 L168 62 Z" />
          {/* C. Black triangle beneath the green graphic. */}
          <path fill={`url(#corner-dark-${card.uid})`} d="M46 96 L168 72 L168 114 Z" />
        </svg>
      </div>
      <div className={styles.standardBody}>
        <div className={styles.notch} aria-hidden />
        {card.assets.companyLogo ? (
          <div className={styles.brand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.brandLogo} src={card.assets.companyLogo} alt={`${company || 'Organisation'} logo`} />
          </div>
        ) : null}
        <div className={isDesktop ? styles.desktopMain : undefined}>
          <div className={styles.person}>
            {card.assets.profile ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={styles.standardPhoto} src={card.assets.profile} alt={name} />
            ) : (
              <span className={`${styles.standardPhoto} ${styles.initials}`} aria-hidden>{initials}</span>
            )}
            <div className={styles.standardIdentity}>
              <h2>{name}</h2>
              {title ? <p className={styles.pill}>{title}</p> : null}
              {bio ? <p className={styles.blurb}>{bio}</p> : null}
              <ul className={styles.contacts}>
                {contacts.map(({ icon: Icon, value }) => (
                  <li key={value}>
                    <span className={styles.contactIcon}><Icon size={12} /></span>
                    <span className={styles.contactValue}>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <EmployeePanel card={card} />
        </div>
        {addressLines.length > 0 ? (
          <div className={styles.location}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.locationFlag} src="/south-africa-flag.png" alt="" />
            {branchName ? <strong className={styles.locationBranch}>{branchName}</strong> : null}
            <span className={styles.locationDivider} aria-hidden />
            <div className={styles.locationAddress}>
              <MapPin size={16} />
              <div>
                {addressLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        ) : null}
        {hasExtras ? (
          <div className={styles.standardExtra}>
            {extras.hours?.trim() ? <p><strong>Hours</strong> {extras.hours}</p> : null}
            {extras.companyDescription?.trim() ? <p>{extras.companyDescription}</p> : null}
            {extras.services?.trim() ? <p><strong>Services</strong> {extras.services}</p> : null}
            {extras.extraLink?.trim() ? (
              <p>
                <a href={safeLink(extras.extraLink)} target="_blank" rel="noreferrer">
                  {extras.extraLink}
                </a>
              </p>
            ) : null}
          </div>
        ) : null}
        {quickActions.length > 0 ? (
          <div className={styles.standardActions}>
            {quickActions.map((action) => {
              const Icon = actionIcons[action.id as keyof typeof actionIcons] ?? Share2;
              return (
                <button
                  type="button"
                  key={action.id}
                  aria-label={action.label}
                  onClick={() => onAction(action.id)}
                >
                  <Icon size={14} />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        {showShareBar ? (
          <div className={styles.shareBar}>
            {showShare ? (
              <button type="button" className={styles.shareMine} aria-label="Share My Card" onClick={() => onAction('share')}>
                <Share2 size={18} strokeWidth={2.25} />
                <span>Share My<br />Card</span>
              </button>
            ) : null}
            {showShare && showSave ? <span className={styles.shareSep} aria-hidden /> : null}
            <div className={styles.sharePills}>
              {showSave ? (
                <button type="button" className={styles.shareVcard} aria-label="Business Card" onClick={() => onAction('save')}>
                  <Mail size={15} strokeWidth={2.25} />
                  <span>Business<br />Card</span>
                </button>
              ) : null}
              <button type="button" className={styles.shareBadge} aria-label="Employee Badge" onClick={() => onAction('badge')}>
                <IdCard size={15} strokeWidth={2.25} />
                <span>Employee<br />Badge</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.shareBar}>
            <div className={styles.sharePills}>
              <button type="button" className={styles.shareBadge} aria-label="Employee Badge" onClick={() => onAction('badge')}>
                <IdCard size={15} strokeWidth={2.25} />
                <span>Employee<br />Badge</span>
              </button>
            </div>
          </div>
        )}
        <StandardSocials card={card} />
      </div>
    </motion.article>
  );
}
