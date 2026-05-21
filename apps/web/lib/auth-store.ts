import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { apiRequest } from "./api";

export type AuthUser = Readonly<{
    id: string;
    email: string;
    name: string;
    role: string;
}>;

type AuthState = Readonly<{
    token: string | null;
    user: AuthUser | null;
    setFromToken: (token: string) => Promise<void>;
    logout: () => void;
}>;

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            token: null,
            user: null,
            setFromToken: async (token: string) => {
                const me = await apiRequest<AuthUser & { interests?: unknown; servicesProvided?: unknown }>(
                    "/users/me",
                    { token, method: "GET" },
                );
                set({
                    token,
                    user: {
                        id: me.id,
                        email: me.email,
                        name: me.name,
                        role: me.role,
                    },
                });
            },
            logout: () => {
                set({ token: null, user: null });
            },
        }),
        {
            name: "vernatun-youth-auth",
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({ token: state.token, user: state.user }),
            skipHydration: true,
        },
    ),
);

export function getStoredToken(): string | null {
    return useAuthStore.getState().token;
}
