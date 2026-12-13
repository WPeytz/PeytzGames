/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_POSTHOG_KEY?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  PeytzGameAnalytics?: {
    started(properties?: Record<string, string | number | boolean>): void;
    finished(
      score: number,
      durationSeconds: number,
      levelReached?: number,
    ): void;
    died(level: number, cause: string): void;
    highScore(score: number): void;
    achievement(achievement: string): void;
    tutorialStarted(): void;
    tutorialCompleted(): void;
    playable(): void;
    crashed(error: unknown): void;
  };
}
