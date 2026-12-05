import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/modules/auth/application/AuthContext";
import { InactivitySessionGuard } from "@/modules/auth/presentation/InactivitySessionGuard";
import { queryClient } from "./queryClient";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
          <InactivitySessionGuard />
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}
