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

/** Starting colours and shape for Standard — Bit Drywall green brand. */
export const TEMPLATE_DESIGNS: Record<string, TemplatePalette> = {
  standard: {
    primaryColor: '#05d96a',
    secondaryColor: '#04b058',
    backgroundColor: '#ffffff',
    textColor: '#171717',
    accentColor: '#c8f7de',
    fontFamily: 'Urbanist',
    fontSize: 16,
    radius: 28,
    shadow: 18,
  },
};

/** Applies the Standard palette without touching actions, pattern, or images. */
export function designForTemplate(_layout: string, current: CardDesign): CardDesign {
  return { ...current, ...TEMPLATE_DESIGNS.standard, layout: 'standard' };
}
