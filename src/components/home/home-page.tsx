import { HeroCodeInput } from "./hero-code-input";
import { LeaderboardPreview } from "./leaderboard-preview";

export async function HomePage() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-20 pb-16">
        <HeroCodeInput />
        <LeaderboardPreview />
      </div>
    </main>
  );
}
