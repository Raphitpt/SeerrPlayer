import { configureStore } from '@reduxjs/toolkit';
import appSettingsSlice, { type AppSettingsState } from './appSettingsSlice';
import jellyfinSlice, { type JellyfinState } from './jellyfinSlice';
import serverSettingsSlice, {
  type ServerSettingsState,
} from './serverSettingsSlice';

export interface RootState {
  appSettings: AppSettingsState;
  serverSettings: ServerSettingsState;
  jellyfin: JellyfinState;
}

export default configureStore({
  reducer: {
    appSettings: appSettingsSlice,
    serverSettings: serverSettingsSlice,
    jellyfin: jellyfinSlice,
  },
});
