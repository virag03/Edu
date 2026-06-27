/**
 * ─────────────────────────────────────────────────────────
 *  SCHOOL CONFIGURATION — White-Label Settings
 *  ─────────────────────────────────────────────────────────
 *  To sell this app to a new school, only update the values
 *  in this file (or in app.json → "extra" block).
 *  Every screen reads from here. No other file needs editing.
 * ─────────────────────────────────────────────────────────
 */

import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

export const SCHOOL_NAME: string =
  extra.schoolName ?? 'EduManage Pro';

export const SCHOOL_SUBTITLE: string =
  extra.schoolSubtitle ?? 'School Management System';

export const SCHOOL_MOTTO: string =
  extra.schoolMotto ?? 'Empowering Minds, Building Futures';

export const SCHOOL_SHORT_NAME: string =
  extra.schoolShortName ?? 'EMP';

// ── Palette ──────────────────────────────────────────────
// Deep navy primary — professional academic feel
export const PRIMARY_COLOR: string =
  extra.primaryColor ?? '#1A2B5E';

// Royal blue — secondary actions / highlights
export const SECONDARY_COLOR: string =
  extra.secondaryColor ?? '#2D4A9E';

// Warm gold accent — badges, highlights
export const ACCENT_COLOR: string =
  extra.accentColor ?? '#F5A623';

// ── Derived ──────────────────────────────────────────────
export const PRIMARY_LIGHT: string =
  extra.primaryLight ?? '#E8EDF7';

export const SURFACE_COLOR = '#FFFFFF';
export const BACKGROUND_COLOR = '#F4F6FB';
export const TEXT_PRIMARY = '#0F1F45';
export const TEXT_SECONDARY = '#6B7B99';
export const SUCCESS_COLOR = '#1DB954';
export const ERROR_COLOR = '#E63946';
export const WARNING_COLOR = '#F5A623';

// ── Gradient stops ────────────────────────────────────────
export const HEADER_GRADIENT: [string, string] = [
  extra.gradientStart ?? '#1A2B5E',
  extra.gradientEnd   ?? '#2D4A9E',
];
