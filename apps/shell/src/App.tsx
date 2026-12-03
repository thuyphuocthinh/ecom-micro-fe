import { RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/libs/queryClient.ts";
import { AuthProvider } from "@/features/auth";
import { SocketProvider } from "@/providers/SocketProvider.tsx";
import { router } from "@/router.tsx";

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
          <RouterProvider router={router} />
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
