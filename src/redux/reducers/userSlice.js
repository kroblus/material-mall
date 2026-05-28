import { createSlice } from '@reduxjs/toolkit';

const USER_SESSION_KEY = 'online-stone-user-session';

const sanitizeUser = (user = {}) => {
    const { password, ...safeUser } = user || {};
    return safeUser;
};

const readStoredSession = () => {
    if (typeof window === 'undefined') {
        return { role: '', user: {} };
    }

    try {
        const stored = window.localStorage.getItem(USER_SESSION_KEY);
        if (!stored) {
            return { role: '', user: {} };
        }
        const parsed = JSON.parse(stored);
        return {
            role: parsed?.role || '',
            user: sanitizeUser(parsed?.user || {}),
        };
    } catch (error) {
        window.localStorage.removeItem(USER_SESSION_KEY);
        return { role: '', user: {} };
    }
};

const persistSession = (session) => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
};

const clearStoredSession = () => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(USER_SESSION_KEY);
};

export const userSlice = createSlice({
    name: 'user',
    initialState: readStoredSession(),
    reducers: {
        setUser: (state, action) => {
            const nextSession = {
                role: action.payload?.role || '',
                user: sanitizeUser(action.payload?.user || {}),
            };
            state.role = nextSession.role;
            state.user = nextSession.user;
            persistSession(nextSession);
        },
        clearUser: (state) => {
            state.role = '';
            state.user = {};
            clearStoredSession();
        },
    },
});

export const { setUser, clearUser } = userSlice.actions;

export default userSlice.reducer;
