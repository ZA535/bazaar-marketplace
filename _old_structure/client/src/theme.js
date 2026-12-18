import { alpha, createTheme } from '@mui/material/styles';

// Brand palette: deep trustworthy blue with a warm amber accent.
const brand = {
  50: '#EEF3FF',
  100: '#DCE6FF',
  200: '#B9CCFF',
  300: '#8AA9FB',
  400: '#4F7AF0',
  500: '#2A5BE0',
  600: '#1D47C8',
  700: '#1838A3',
  800: '#152F82',
  900: '#0B1B3F',
};
const amber = { main: '#FFB020', light: '#FFC85C', dark: '#E09400', contrastText: '#1A1203' };
const ink = '#0F172A';
const muted = '#5B6475';
const line = '#E6E9F0';

const shadowSm = '0 1px 2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.08)';
const shadowMd = '0 4px 12px rgba(15, 23, 42, 0.08), 0 2px 4px rgba(15, 23, 42, 0.04)';
const shadowLg = '0 18px 40px rgba(15, 23, 42, 0.12), 0 4px 10px rgba(15, 23, 42, 0.05)';

const theme = createTheme({
  palette: {
    primary: { main: brand[600], light: brand[400], dark: brand[800], contrastText: '#fff', ...brand },
    secondary: amber,
    success: { main: '#0E9F6E', light: '#E7F8F0', dark: '#05744F' },
    error: { main: '#E02D4F', light: '#FDECEF', dark: '#B4143A' },
    warning: { main: '#D97706', light: '#FEF4E6', dark: '#A15C07' },
    info: { main: '#0284C7', light: '#E6F4FB', dark: '#075985' },
    text: { primary: ink, secondary: muted },
    divider: line,
    background: { default: '#F4F6FA', paper: '#FFFFFF' },
    navy: { main: brand[900], contrastText: '#fff' },
  },
  // sx borderRadius numbers are multiplied by this (borderRadius: 3 => 12px).
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.03em' },
    h2: { fontWeight: 800, letterSpacing: '-0.025em' },
    h3: { fontWeight: 800, letterSpacing: '-0.02em', fontSize: '2rem' },
    h4: { fontWeight: 800, letterSpacing: '-0.02em', fontSize: '1.6rem' },
    h5: { fontWeight: 700, letterSpacing: '-0.015em', fontSize: '1.25rem' },
    h6: { fontWeight: 700, letterSpacing: '-0.01em', fontSize: '1.05rem' },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
    overline: { fontWeight: 700, letterSpacing: '0.08em' },
  },
  customShadows: { sm: shadowSm, md: shadowMd, lg: shadowLg },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: 'antialiased' },
        'a': { color: 'inherit', textDecoration: 'none' },
        '::selection': { background: brand[100] },
        '.no-scrollbar': { scrollbarWidth: 'none' },
        '.no-scrollbar::-webkit-scrollbar': { display: 'none' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, paddingInline: 18 },
        sizeLarge: { paddingBlock: 12, fontSize: '1rem', borderRadius: 12 },
        sizeSmall: { paddingInline: 12, borderRadius: 8 },
        outlined: { borderColor: line, '&:hover': { borderColor: brand[300], background: brand[50] } },
        containedSecondary: { '&:hover': { background: amber.light } },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        rounded: { borderRadius: 12 },
        outlined: { borderColor: line },
        elevation1: { boxShadow: shadowSm },
        elevation4: { boxShadow: shadowMd },
        elevation8: { boxShadow: shadowLg },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 16, borderColor: line } },
    },
    MuiCardContent: { styleOverrides: { root: { '&:last-child': { paddingBottom: 16 } } } },
    MuiAppBar: { defaultProps: { elevation: 0, color: 'inherit' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: line },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#C5CCDA' },
          '&.Mui-focused': { boxShadow: `0 0 0 4px ${alpha(brand[500], 0.12)}` },
        },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontWeight: 500 } } },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 8 },
        sizeSmall: { height: 24, fontSize: '0.75rem' },
      },
    },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } } },
    MuiTabs: { styleOverrides: { root: { minHeight: 44 }, indicator: { height: 3, borderRadius: 3 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: line },
        head: {
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: muted,
          backgroundColor: '#F8FAFC',
        },
      },
    },
    MuiTableRow: { styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 14, boxShadow: shadowLg, border: `1px solid ${line}` } } },
    MuiMenuItem: { styleOverrides: { root: { borderRadius: 8, marginInline: 6, paddingBlock: 9 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700, fontSize: '1.15rem' } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: ink, fontSize: '0.75rem', borderRadius: 8 } } },
    MuiBadge: { styleOverrides: { badge: { fontWeight: 700 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiListItemButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiLink: { defaultProps: { underline: 'hover' }, styleOverrides: { root: { fontWeight: 600 } } },
    MuiPaginationItem: { styleOverrides: { root: { fontWeight: 600, borderRadius: 10 } } },
    MuiRating: { styleOverrides: { iconFilled: { color: amber.main }, iconEmpty: { color: '#D9DEE8' } } },
    MuiSkeleton: { defaultProps: { animation: 'wave' } },
    MuiAvatar: { styleOverrides: { rounded: { borderRadius: 10 } } },
    MuiToggleButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiSnackbarContent: { styleOverrides: { root: { borderRadius: 12 } } },
  },
});

export default theme;
