import { createSlice } from '@reduxjs/toolkit';

export const userSlice = createSlice({
    name: 'user',
    initialState: {
        role: '',
        user: {},
    },
    reducers: {
        setUser: (state, action) => {
            state.role = action.payload.role;
            state.user = action.payload.user;
        },
        clearUser: (state) => {
            state.role = '';
            state.user = {};
        },
    },
});

export const { setUser, clearUser } = userSlice.actions;

export default userSlice.reducer;
