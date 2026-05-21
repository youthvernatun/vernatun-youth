"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/lib/auth-store";

/** True after sessionStorage auth state is restored on the client (SSR-safe). */
export function useAuthHydrated(): boolean {
    const [hydrated, setHydrated] = useState<boolean>(false);

    useEffect(() => {
        const finish = (): void => {
            setHydrated(true);
        };
        const unsub = useAuthStore.persist.onFinishHydration(finish);
        if (useAuthStore.persist.hasHydrated()) {
            finish();
        }
        return unsub;
    }, []);

    return hydrated;
}
