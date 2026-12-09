import { Routes, Route } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { WorldPage } from "@/components/pages/WorldPage";
import { LeaderboardPage } from "@/components/pages/LeaderboardPage";
import { HistoryPage } from "@/components/pages/HistoryPage";
import { NotFoundPage } from "@/components/pages/NotFoundPage";
import { AuthPrompt } from "@/components/auth/AuthPrompt";
import { useAuth } from "@/context/AuthContext";

export default function App() {
  const { userId, loading } = useAuth();

  while (loading) return null;

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={userId ? <WorldPage /> : <AuthPrompt onClose={() => {}} />} />
        <Route
          path="/leaderboard"
          element={userId ? <LeaderboardPage /> : <AuthPrompt onClose={() => {}} />}
        />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}
