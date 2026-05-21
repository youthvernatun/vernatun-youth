"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/auth-store";

export function AuthBootstrap(): null {
    const setFromToken = useAuthStore((s) => s.setFromToken);
    const logout = useAuthStore((s) => s.logout);

    useEffect(() => {
        const syncUserFromToken = (): void => {
            const { token, user } = useAuthStore.getState();
            if (token !== null && user === null) {
                void setFromToken(token).catch(() => {
                    logout();
                });
            }
        };

        const unsub = useAuthStore.persist.onFinishHydration(syncUserFromToken);
        void useAuthStore.persist.rehydrate();
        if (useAuthStore.persist.hasHydrated()) {
            syncUserFromToken();
        }
        return unsub;
    }, [setFromToken, logout]);

    return null;
}
