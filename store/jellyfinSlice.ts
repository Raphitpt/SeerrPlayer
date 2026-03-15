import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

export interface JellyfinCredentials {
  serverUrl: string;
  userId: string;
  accessToken: string;
}

export interface JellyfinState {
  serverUrl: string | null;
  userId: string | null;
  accessToken: string | null;
}

export const initialState: JellyfinState = {
  serverUrl: null,
  userId: null,
  accessToken: null,
};

const jellyfinSlice = createSlice({
  name: 'jellyfin',
  initialState,
  reducers: {
    setJellyfinCredentials(
      state,
      action: PayloadAction<JellyfinCredentials>
    ) {
      state.serverUrl = action.payload.serverUrl;
      state.userId = action.payload.userId;
      state.accessToken = action.payload.accessToken;
    },
    clearJellyfinCredentials(state) {
      state.serverUrl = null;
      state.userId = null;
      state.accessToken = null;
    },
  },
});

export const { setJellyfinCredentials, clearJellyfinCredentials } =
  jellyfinSlice.actions;

export default jellyfinSlice.reducer;
