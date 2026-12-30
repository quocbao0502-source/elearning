import type { AccentTheme, QuestionFontScale } from '../types/quiz';

export interface AccentPalette {
  label: string;
  swatchHex: string;
  topStripeGradient: string;
  brandIconGradient: string;
  activeNavGradient: string;
  primaryButton: string;
  accentText: string;
}

export const ACCENT_THEMES: Record<AccentTheme, AccentPalette> = {
  blue: {
    label: 'Xanh EVN (Mặc định)',
    swatchHex: '#1d4ed8',
    topStripeGradient: 'from-blue-700 via-sky-500 to-amber-500',
    brandIconGradient: 'from-blue-700 to-indigo-800',
    activeNavGradient: 'from-blue-600 to-indigo-600 shadow-blue-600/20',
    primaryButton: 'bg-blue-700 hover:bg-blue-800',
    accentText: 'text-blue-700',
  },
  indigo: {
    label: 'Tím than (Indigo)',
    swatchHex: '#4338ca',
    topStripeGradient: 'from-indigo-700 via-violet-500 to-sky-500',
    brandIconGradient: 'from-indigo-700 to-purple-800',
    activeNavGradient: 'from-indigo-600 to-violet-600 shadow-indigo-600/20',
    primaryButton: 'bg-indigo-700 hover:bg-indigo-800',
    accentText: 'text-indigo-700',
  },
  emerald: {
    label: 'Xanh ngọc (Emerald)',
    swatchHex: '#047857',
    topStripeGradient: 'from-emerald-700 via-teal-500 to-sky-500',
    brandIconGradient: 'from-emerald-700 to-teal-800',
    activeNavGradient: 'from-emerald-600 to-teal-600 shadow-emerald-600/20',
    primaryButton: 'bg-emerald-700 hover:bg-emerald-800',
    accentText: 'text-emerald-700',
  },
  amber: {
    label: 'Vàng cam (Amber)',
    swatchHex: '#d97706',
    topStripeGradient: 'from-amber-600 via-orange-500 to-rose-500',
    brandIconGradient: 'from-amber-600 to-orange-700',
    activeNavGradient: 'from-amber-600 to-orange-600 shadow-amber-600/20',
    primaryButton: 'bg-amber-600 hover:bg-amber-700',
    accentText: 'text-amber-700',
  },
  slate: {
    label: 'Tối giản (Slate)',
    swatchHex: '#0f172a',
    topStripeGradient: 'from-slate-800 via-slate-600 to-blue-600',
    brandIconGradient: 'from-slate-800 to-slate-950',
    activeNavGradient: 'from-slate-800 to-slate-900 shadow-slate-700/20',
    primaryButton: 'bg-slate-900 hover:bg-slate-800',
    accentText: 'text-slate-800',
  },
};

export function getAccentPalette(theme?: AccentTheme): AccentPalette {
  return ACCENT_THEMES[theme ?? 'blue'] ?? ACCENT_THEMES.blue;
}

export function getQuestionFontClasses(scale?: QuestionFontScale): {
  stem: string;
  option: string;
} {
  switch (scale) {
    case 'large':
      return {
        stem: 'text-xl sm:text-2xl',
        option: 'text-base sm:text-[17px]',
      };
    case 'xlarge':
      return {
        stem: 'text-2xl sm:text-[26px]',
        option: 'text-lg sm:text-[19px]',
      };
    default:
      return {
        stem: 'text-lg sm:text-xl',
        option: 'text-base',
      };
  }
}

export function getFrostedCardStyle(cardOpacity?: number): {
  backgroundColor: string;
} {
  const clamped = Math.min(100, Math.max(60, Number(cardOpacity) || 92));
  return {
    backgroundColor: `rgba(255, 255, 255, ${(clamped / 100).toFixed(2)})`,
  };
}
