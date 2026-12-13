// Signed-in website visitor (Google / Truecaller). Separate from the admin session in authSlice.ts.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type SiteUser = { id: string; name: string; email: string | null; phone: string | null; avatarUrl: string; providers: string[] };
export type UserSession = { token: string; user: SiteUser };
type UserState = { token: string | null; user: SiteUser | null; hydrated: boolean };

const initialState: UserState = { token: null, user: null, hydrated: false };

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    userSignedIn: (s, a: PayloadAction<UserSession>) => {
      s.token = a.payload.token;
      s.user = a.payload.user;
    },
    userSignedOut: (s) => {
      s.token = null;
      s.user = null;
    },
    userHydrated: (s, a: PayloadAction<UserSession | null>) => {
      if (a.payload?.token) {
        s.token = a.payload.token;
        s.user = a.payload.user;
      }
      s.hydrated = true;
    },
  },
});

export const { userSignedIn, userSignedOut, userHydrated } = userSlice.actions;
export default userSlice.reducer;
