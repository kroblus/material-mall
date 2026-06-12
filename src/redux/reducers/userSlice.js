import { createSlice } from '@reduxjs/toolkit';

const sanitizeUser = (user = {}) => {
    const { password, ...safeUser } = user || {};
    return safeUser;
};

export const userSlice = createSlice({
    name: 'user',
    initialState: {
        role: '',
        user: {},
        sessionChecked: false,
    },
    reducers: {
        setUser: (state, action) => {
            state.role = action.payload?.role || '';
            state.user = sanitizeUser(action.payload?.user || {});
        },
        clearUser: (state) => {
            state.role = '';
            state.user = {};
        },
        finishSessionCheck: (state) => {
            state.sessionChecked = true;
        },
    },
});

export const { setUser, clearUser, finishSessionCheck } = userSlice.actions;

export default userSlice.reducer;
