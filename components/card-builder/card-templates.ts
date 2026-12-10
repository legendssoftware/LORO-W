import type { CardDesign } from '@/api/types/card-builder';

/** Templates available in the builder. `id` is the value stored on `design.layout`. */
export interface CardTemplate {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export const CARD_TEMPLATES: readonly CardTemplate[] = [
  { id: 'standard', name: 'Standard', description: 'Portrait, role & contacts' },
];

interface TemplatePalette {
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly backgroundColor: string;
  readonly textColor: string;
  readonly accentColor: string;
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly radius: number;
  readonly shadow: number;
}

/** Starting colours and shape for Standard. Later edits stay on the card. */
export const TEMPLATE_DESIGNS: Record<string, TemplatePalette> = {
  standard: {
    primaryColor: '#00d98a',
    secondaryColor: '#00a36a',
    backgroundColor: '#ffffff',
    textColor: '#1c1c1c',
    accentColor: '#d7c6ff',
    fontFamily: 'Sans',
    fontSize: 16,
    radius: 28,
    shadow: 18,
  },
};

/** Applies the Standard palette without touching actions, pattern, or images. */
export function designForTemplate(_layout: string, current: CardDesign): CardDesign {
  return { ...current, ...TEMPLATE_DESIGNS.standard, layout: 'standard' };
}
