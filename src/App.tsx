import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AboutScreen } from "./screens/AboutScreen";
import { DeskScreen } from "./screens/DeskScreen";
import { EvidenceScreen } from "./screens/EvidenceScreen";
import { MarketScreen } from "./screens/MarketScreen";
import { NotFoundScreen } from "./screens/NotFoundScreen";
import { PortfolioScreen } from "./screens/PortfolioScreen";
import { ResearchScreen } from "./screens/ResearchScreen";
import { ResearchProvider } from "./state/ResearchStore";
import { LiveSourcesProvider } from "./state/LiveSources";

export default function App() {
  return (
    <ResearchProvider>
      <LiveSourcesProvider>
        <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DeskScreen />} />
          <Route path="market" element={<MarketScreen />} />
          <Route path="research" element={<ResearchScreen />} />
          <Route path="debate" element={<Navigate to="/research" replace />} />
          <Route path="evidence" element={<EvidenceScreen />} />
          <Route path="portfolio" element={<PortfolioScreen />} />
          <Route path="about" element={<AboutScreen />} />
          <Route path="*" element={<NotFoundScreen />} />
          </Route>
        </Routes>
      </LiveSourcesProvider>
    </ResearchProvider>
  );
}
