// cartSlice.js
import { createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
    name: 'cart',
    initialState: {
        items: [],
    },
    reducers: {
        setCartItems: (state, action) => {
            state.items = action.payload;
        },
        clearCartState: (state) => {
            state.items = [];
        },
    },
});

export const { setCartItems, clearCartState } = cartSlice.actions;

export default cartSlice.reducer;
