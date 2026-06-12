import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';
import { Outlet } from 'react-router';
import SessionBootstrap from '../components/routing/SessionBootstrap';
import store from '../redux/store';
import theme from '../theme';

export default function AppShell() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Provider store={store}>
        <SessionBootstrap>
          <Outlet />
        </SessionBootstrap>
      </Provider>
    </ThemeProvider>
  );
}
