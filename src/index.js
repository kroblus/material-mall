import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import {RouterProvider} from "react-router-dom";
import router from "./router";
import {Provider} from "react-redux";
import store from "./redux/store";
import {createTheme, ThemeProvider} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import './i18n';

const root = ReactDOM.createRoot(document.getElementById('root'));
const theme = createTheme({
    palette: {
        primary: {
            main: '#1976d2',
        },
        secondary: {
            main: '#dc004e',
        },
    },
});

root.render(
    <ThemeProvider theme={theme}>
        <CssBaseline />
        <Provider store={store}>
            <RouterProvider router={router}>
                <React.StrictMode>
                    <App />
                </React.StrictMode>
            </RouterProvider>
        </Provider>
    </ThemeProvider>



);

