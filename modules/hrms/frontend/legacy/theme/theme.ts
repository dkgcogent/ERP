import { createTheme } from '@mui/material/styles';

// Modern color palette
const colors = {
  primary: {
    50: '#eff4ff',
    100: '#dbe6fe',
    200: '#bfd3fd',
    300: '#93b4fb',
    400: '#3b6ef0',
    500: '#2b5de0',
    600: '#1f4fd1',
    700: '#1a43b3',
    800: '#17398f',
    900: '#0f2466',
  },
  secondary: {
    50: '#EEF2FF',
    100: '#E0E7FF',
    200: '#C7D2FE',
    300: '#A5B4FC',
    400: '#818CF8',
    500: '#1f4fd1',
    600: '#1a43b3',
    700: '#3730A3',
    800: '#312E81',
    900: '#1E1B4B',
  },
  success: {
    50: '#E8F5E9',
    100: '#C8E6C9',
    200: '#A5D6A7',
    300: '#81C784',
    400: '#66BB6A',
    500: '#4CAF50',
    600: '#43A047',
    700: '#388E3C',
    800: '#2E7D32',
    900: '#1B5E20',
  },
  warning: {
    50: '#FFF3E0',
    100: '#FFE0B2',
    200: '#FFCC80',
    300: '#FFB74D',
    400: '#FFA726',
    500: '#FF9800',
    600: '#FB8C00',
    700: '#F57C00',
    800: '#EF6C00',
    900: '#E65100',
  },
  error: {
    50: '#FFEBEE',
    100: '#FFCDD2',
    200: '#EF9A9A',
    300: '#E57373',
    400: '#EF5350',
    500: '#F44336',
    600: '#E53935',
    700: '#D32F2F',
    800: '#C62828',
    900: '#B71C1C',
  },
  grey: {
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
  },
};

// Create modern enterprise theme
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: colors.primary[600],
      light: colors.primary[400],
      dark: colors.primary[800],
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: colors.secondary[500],
      light: colors.secondary[300],
      dark: colors.secondary[700],
      contrastText: '#FFFFFF',
    },
    success: {
      main: colors.success[500],
      light: colors.success[300],
      dark: colors.success[700],
    },
    warning: {
      main: colors.warning[500],
      light: colors.warning[300],
      dark: colors.warning[700],
    },
    error: {
      main: colors.error[500],
      light: colors.error[300],
      dark: colors.error[700],
    },
    background: {
      default: '#F3F6F8',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#142536',
      secondary: '#64748B',
    },
    grey: colors.grey,
    divider: '#E2E8F0',
  },
  typography: {
    fontFamily: [
      '"Plus Jakarta Sans"',
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.5rem',
      fontWeight: 700,
      lineHeight: 1.2,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 700,
      lineHeight: 1.3,
      letterSpacing: '-0.01em',
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 600,
      lineHeight: 1.4,
    },
    h4: {
      fontSize: '1.75rem',
      fontWeight: 750,
      letterSpacing: '-0.02em',
      lineHeight: 1.4,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.5,
    },
    h6: {
      fontSize: '1.0625rem',
      fontWeight: 650,
      lineHeight: 1.5,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.6,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.6,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  shape: {
    borderRadius: 6,
  },
  shadows: [
    'none',
    '0px 1px 3px rgba(0, 0, 0, 0.05), 0px 1px 2px rgba(0, 0, 0, 0.1)',
    '0px 2px 6px rgba(0, 0, 0, 0.05), 0px 2px 4px rgba(0, 0, 0, 0.08)',
    '0px 4px 12px rgba(0, 0, 0, 0.05), 0px 2px 6px rgba(0, 0, 0, 0.08)',
    '0px 6px 16px rgba(0, 0, 0, 0.06), 0px 4px 8px rgba(0, 0, 0, 0.08)',
    '0px 8px 24px rgba(0, 0, 0, 0.06), 0px 6px 12px rgba(0, 0, 0, 0.1)',
    '0px 12px 32px rgba(0, 0, 0, 0.08), 0px 8px 16px rgba(0, 0, 0, 0.1)',
    '0px 16px 40px rgba(0, 0, 0, 0.08), 0px 12px 24px rgba(0, 0, 0, 0.12)',
    '0px 20px 48px rgba(0, 0, 0, 0.1), 0px 16px 32px rgba(0, 0, 0, 0.12)',
    '0px 24px 56px rgba(0, 0, 0, 0.12), 0px 20px 40px rgba(0, 0, 0, 0.14)',
    '0px 28px 64px rgba(0, 0, 0, 0.14), 0px 24px 48px rgba(0, 0, 0, 0.16)',
    '0px 32px 72px rgba(0, 0, 0, 0.16), 0px 28px 56px rgba(0, 0, 0, 0.18)',
    '0px 36px 80px rgba(0, 0, 0, 0.18), 0px 32px 64px rgba(0, 0, 0, 0.2)',
    '0px 40px 88px rgba(0, 0, 0, 0.2), 0px 36px 72px rgba(0, 0, 0, 0.22)',
    '0px 44px 96px rgba(0, 0, 0, 0.22), 0px 40px 80px rgba(0, 0, 0, 0.24)',
    '0px 48px 104px rgba(0, 0, 0, 0.24), 0px 44px 88px rgba(0, 0, 0, 0.26)',
    '0px 52px 112px rgba(0, 0, 0, 0.26), 0px 48px 96px rgba(0, 0, 0, 0.28)',
    '0px 56px 120px rgba(0, 0, 0, 0.28), 0px 52px 104px rgba(0, 0, 0, 0.3)',
    '0px 60px 128px rgba(0, 0, 0, 0.3), 0px 56px 112px rgba(0, 0, 0, 0.32)',
    '0px 64px 136px rgba(0, 0, 0, 0.32), 0px 60px 120px rgba(0, 0, 0, 0.34)',
    '0px 68px 144px rgba(0, 0, 0, 0.34), 0px 64px 128px rgba(0, 0, 0, 0.36)',
    '0px 72px 152px rgba(0, 0, 0, 0.36), 0px 68px 136px rgba(0, 0, 0, 0.38)',
    '0px 76px 160px rgba(0, 0, 0, 0.38), 0px 72px 144px rgba(0, 0, 0, 0.4)',
    '0px 80px 168px rgba(0, 0, 0, 0.4), 0px 76px 152px rgba(0, 0, 0, 0.42)',
    '0px 84px 176px rgba(0, 0, 0, 0.42), 0px 80px 160px rgba(0, 0, 0, 0.44)',
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 4,
          padding: '9px 20px',
          fontSize: '0.875rem',
          fontWeight: 650,
          letterSpacing: '0.01em',
          textTransform: 'none',
          transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s, border-color 0.2s',
          '&:hover': { transform: 'translateY(-1px)' },
          '&:active': { transform: 'translateY(0) scale(0.97)' },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover, &:active': { transform: 'none' } },
        },
        containedPrimary: {
          background: 'linear-gradient(180deg, #2a5be0 0%, #1f4fd1 55%, #1a43b3 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 1px 2px rgba(31, 79, 209,0.4), 0 10px 20px -10px rgba(31, 79, 209,0.9)',
          '&:hover': {
            background: 'linear-gradient(180deg, #1f4fd1 0%, #1a43b3 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 4px rgba(31, 79, 209,0.35), 0 14px 24px -10px rgba(31, 79, 209,1)',
          },
        },
        outlinedPrimary: {
          borderColor: 'rgba(31, 79, 209,0.45)',
          '&:hover': { borderColor: '#1f4fd1', backgroundColor: '#eff4ff' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 4, transition: 'background-color 0.2s, transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)', '&:active': { transform: 'scale(0.92)' } },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          border: '1px solid #E2E8F0',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(20,37,54,0.04), 0 10px 26px -16px rgba(20,37,54,0.22)',
          transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s',
          '&:hover': {
            borderColor: 'rgba(31, 79, 209,0.35)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 1px rgba(31, 79, 209,0.08), 0 18px 36px -18px rgba(31, 79, 209,0.38)',
            transform: 'translateY(-3px)',
          },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: 6, backgroundImage: 'none' },
        elevation1: { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(20,37,54,0.04), 0 10px 26px -16px rgba(20,37,54,0.22)', border: '1px solid #E2E8F0' },
        elevation2: { boxShadow: '0 1px 2px rgba(20,37,54,0.05), 0 12px 28px -14px rgba(20,37,54,0.26)', border: '1px solid #E2E8F0' },
        elevation3: { boxShadow: '0 2px 4px rgba(20,37,54,0.05), 0 16px 32px -14px rgba(20,37,54,0.3)', border: '1px solid #E2E8F0' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 6, boxShadow: '0 2px 6px rgba(20,37,54,0.08), 0 30px 60px -20px rgba(20,37,54,0.45)', border: 0 },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 4, border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(20,37,54,0.05), 0 18px 36px -14px rgba(20,37,54,0.3)' },
      },
    },
    MuiPopover: {
      styleOverrides: { paper: { borderRadius: 4 } },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: '0.875rem',
          '&.Mui-selected': { backgroundColor: '#eff4ff', color: '#1a43b3', fontWeight: 600 },
          '&.Mui-selected:hover': { backgroundColor: '#dbe6fe' },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 6,
            backgroundColor: '#FFFFFF',
            transition: 'box-shadow 0.2s',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#94A3B8' },
            '&.Mui-focused': { boxShadow: '0 0 0 3px rgba(31, 79, 209,0.14)' },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1f4fd1', borderWidth: 1 },
          },
          '& .MuiInputLabel-root.Mui-focused': { color: '#1f4fd1' },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 4, fontWeight: 600, height: 26, letterSpacing: '0.01em' },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem', '&.Mui-selected': { color: '#1f4fd1' } },
      },
    },
    MuiTabs: {
      styleOverrides: { indicator: { height: 3, borderRadius: '3px 3px 0 0', backgroundColor: '#1f4fd1' } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 2 } },
    },
    MuiTableContainer: {
      styleOverrides: { root: { borderRadius: 6 } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: '1px solid #EEF2F6', fontSize: '0.875rem' },
        head: {
          fontWeight: 700,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          backgroundColor: '#F8FAFC',
          color: '#475569',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { transition: 'background-color 0.18s', '&.MuiTableRow-hover:hover': { backgroundColor: 'rgba(239, 244, 255,0.6)' } },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: '#142536', borderRadius: 4, fontSize: '0.75rem', fontWeight: 500 } },
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          paddingLeft: '20px !important',
          paddingRight: '40px !important',
          paddingTop: '14px !important',
          paddingBottom: '14px !important',
          minHeight: '1.4375em !important',
          overflow: 'visible !important',
          textOverflow: 'clip !important',
          whiteSpace: 'nowrap !important',
          width: '100% !important',
          boxSizing: 'border-box',
          '@media (max-width:600px)': {
            paddingLeft: '16px !important',
            paddingRight: '32px !important',
            paddingTop: '10px !important',
            paddingBottom: '10px !important',
          },
          // Ensure all child elements (spans, Box, Typography) don't truncate
          '& > span, & > .MuiTypography-root, & > .MuiBox-root': {
            overflow: 'visible !important',
            textOverflow: 'clip !important',
            whiteSpace: 'nowrap !important',
            maxWidth: 'none !important',
            width: 'auto !important',
            display: 'inline-block !important',
          },
        } as any,
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          '& .MuiSelect-select': {
            overflow: 'visible !important',
            textOverflow: 'clip !important',
            width: '100% !important',
          },
          // When Select has startAdornment (icon), add extra padding
          '& .MuiInputAdornment-root + .MuiSelect-select, & .MuiInputAdornment-positionStart + .MuiSelect-select': {
            paddingLeft: '42px !important',
            '@media (max-width:600px)': {
              paddingLeft: '36px !important',
            },
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1f4fd1' },
        } as any,
        input: {
          overflow: 'visible !important',
          textOverflow: 'clip !important',
        } as any,
      },
    },
  },
});

// Export color palette for use in components
export const themeColors = colors;

