import { createTheme } from '@mui/material/styles';

const ink = '#211c17';
const parchment = '#f7f0e4';
const ivory = '#fffaf0';
const moss = '#1f4840';
const clay = '#9b5b3e';

const theme = createTheme({
  palette: {
    primary: {
      light: '#4d756b',
      main: moss,
      dark: '#12312c',
      contrastText: ivory,
    },
    secondary: {
      light: '#c78665',
      main: clay,
      dark: '#703a28',
      contrastText: ivory,
    },
    background: {
      default: parchment,
      paper: ivory,
    },
    text: {
      primary: ink,
      secondary: '#786f64',
    },
    divider: 'rgba(33, 28, 23, 0.12)',
  },
  typography: {
    fontFamily: [
      '"Avenir Next"',
      '"Segoe UI"',
      '"PingFang SC"',
      '"Microsoft YaHei"',
      'sans-serif',
    ].join(','),
    h1: {
      fontFamily: '"Georgia", "Times New Roman", "Songti SC", serif',
      fontWeight: 700,
      letterSpacing: 0,
    },
    h2: {
      fontFamily: '"Georgia", "Times New Roman", "Songti SC", serif',
      fontWeight: 700,
      letterSpacing: 0,
    },
    h3: {
      fontFamily: '"Georgia", "Times New Roman", "Songti SC", serif',
      fontWeight: 700,
      letterSpacing: 0,
    },
    h4: {
      fontFamily: '"Georgia", "Times New Roman", "Songti SC", serif',
      fontWeight: 700,
      letterSpacing: 0,
    },
    h5: {
      fontWeight: 800,
      letterSpacing: 0,
    },
    h6: {
      fontWeight: 800,
      letterSpacing: 0,
    },
    button: {
      fontWeight: 800,
      letterSpacing: 0,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '*': {
          boxSizing: 'border-box',
        },
        html: {
          scrollBehavior: 'smooth',
        },
        body: {
          margin: 0,
          color: ink,
          backgroundColor: parchment,
          textRendering: 'optimizeLegibility',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': {
          background: 'rgba(155, 91, 62, 0.28)',
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            scrollBehavior: 'auto !important',
            transitionDuration: '0.01ms !important',
          },
        },
        '@keyframes riseIn': {
          from: { opacity: 0, transform: 'translateY(18px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          textTransform: 'none',
          minHeight: 44,
          boxShadow: 'none',
        },
        contained: {
          backgroundColor: ink,
          color: ivory,
          '&:hover': {
            backgroundColor: '#000',
            boxShadow: '0 16px 32px rgba(33, 28, 23, 0.18)',
          },
        },
        outlined: {
          borderColor: 'rgba(33, 28, 23, 0.22)',
          color: ink,
          '&:hover': {
            borderColor: ink,
            backgroundColor: 'rgba(33, 28, 23, 0.04)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 800,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
          },
        },
      },
    },
  },
  shape: {
    borderRadius: 8,
  },
});

export default theme;
