import { lazy, Suspense } from "react";
import { Outlet } from "react-router";
import { SkipLink, Spinner, ErrorBoundary } from "@ecom/ui";
import { Header } from "@/components/Header.tsx";
import { Footer } from "@/components/Footer.tsx";
import { usePrefetchRemotes } from "@/hooks/common/usePrefetchRemotes.ts";

const AiAssistantWidget = lazy(() =>
  import("@/features/ai-assistant/components/AiAssistantWidget.tsx").then(
    (m) => ({ default: m.AiAssistantWidget }),
  ),
);

function PageFallback() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center p-8"
      role="status"
      aria-label="Đang tải..."
    >
      <Spinner className="size-8 text-brand" />
    </div>
  );
}

export function StoreLayout() {
  // When the browser is idle, load the code of the other apps' pages ahead of time (AC-12)
  usePrefetchRemotes();

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink font-body">
      <SkipLink />
      <Header />
      <main id="main" className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Suspense fallback={null}>
        <AiAssistantWidget />
      </Suspense>
    </div>
  );
}
