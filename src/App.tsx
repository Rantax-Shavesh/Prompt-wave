import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AboutScreen } from "./screens/AboutScreen";
import { DebateScreen } from "./screens/DebateScreen";
import { DeskScreen } from "./screens/DeskScreen";
import { EvidenceScreen } from "./screens/EvidenceScreen";
import { MarketScreen } from "./screens/MarketScreen";
import { NotFoundScreen } from "./screens/NotFoundScreen";
import { PortfolioScreen } from "./screens/PortfolioScreen";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DeskScreen />} />
        <Route path="market" element={<MarketScreen />} />
        <Route path="debate" element={<DebateScreen />} />
        <Route path="evidence" element={<EvidenceScreen />} />
        <Route path="portfolio" element={<PortfolioScreen />} />
        <Route path="about" element={<AboutScreen />} />
        <Route path="*" element={<NotFoundScreen />} />
      </Route>
    </Routes>
  );
}
