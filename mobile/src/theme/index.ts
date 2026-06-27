import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import {
  PRIMARY_COLOR,
  SECONDARY_COLOR,
  ACCENT_COLOR,
  PRIMARY_LIGHT,
  BACKGROUND_COLOR,
  SURFACE_COLOR,
  TEXT_PRIMARY,
  SUCCESS_COLOR,
  ERROR_COLOR,
} from '../config/school';

export const lightTheme = {
  ...MD3LightTheme,
  roundness: 3,
  colors: {
    ...MD3LightTheme.colors,
    primary: PRIMARY_COLOR,
    onPrimary: '#FFFFFF',
    primaryContainer: PRIMARY_LIGHT,
    secondary: SECONDARY_COLOR,
    tertiary: ACCENT_COLOR,
    error: ERROR_COLOR,
    background: BACKGROUND_COLOR,
    surface: SURFACE_COLOR,
    onSurface: TEXT_PRIMARY,
    outline: '#C8D0E0',
    surfaceVariant: '#EEF1F8',
    onSurfaceVariant: '#6B7B99',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: SURFACE_COLOR,
      level2: '#F7F9FC',
    },
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  roundness: 3,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#7B9EFF',
    onPrimary: '#0F1F45',
    secondary: '#A0B8FF',
    tertiary: ACCENT_COLOR,
    error: '#FF6B7A',
    background: '#0D1526',
    surface: '#162035',
    onSurface: '#E8EDF7',
    outline: '#2E3D5C',
    surfaceVariant: '#1E2E4A',
    onSurfaceVariant: '#8EA3C8',
  },
};

