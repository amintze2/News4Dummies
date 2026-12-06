import { AddArticlePage } from "@/features/dev/AddArticlePage";
import { ReadingPage } from "@/features/reading/ReadingPage";
import { LearnPage } from "@/routes/LearnPage";
import { MyArticlesPage } from "@/routes/MyArticlesPage";
import { WhatsNewPage } from "@/routes/WhatsNewPage";
import { useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { TabBar } from "./TabBar";

const TAB_PATHS = ["/", "/my-articles", "/learn"];

export function AppShell() {
  const { pathname } = useLocation();
  const onTab = TAB_PATHS.includes(pathname);

  // Full-screen routes (Reading Mode, dev tools) render as a layer on top of
  // the last tab rather than replacing it, so that tab keeps its DOM and
  // scroll position for when the user comes back.
  const [lastTab, setLastTab] = useState(onTab ? pathname : "/");
  if (onTab && pathname !== lastTab) setLastTab(pathname);
  const visibleTab = onTab ? pathname : lastTab;

  return (
    <div className="flex h-svh flex-col">
      <div className="min-h-0 flex-1" aria-hidden={!onTab} inert={!onTab}>
        {TAB_PATHS.map((path) => (
          <div
            key={path}
            hidden={visibleTab !== path}
            data-scroll-container
            className="h-full overflow-y-auto"
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "calc(56px + env(safe-area-inset-bottom))",
            }}
          >
            {path === "/" && <WhatsNewPage />}
            {path === "/my-articles" && <MyArticlesPage />}
            {path === "/learn" && <LearnPage />}
          </div>
        ))}
      </div>
      <TabBar />

      {!onTab && (
        <Routes>
          <Route path="/article/:id" element={<ReadingPage />} />
          {/* TEMPORARY (#23): remove with the paste form in Iteration 2 */}
          <Route path="/dev/add-article" element={<AddArticlePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </div>
  );
}
