import posthog from 'posthog-js';

const ANONYMOUS_ID_KEY = 'peytzgames:anonymous-id';
const VISITOR_KEY = 'peytzgames:visitor';
const SESSION_KEY = 'peytzgames:analytics-session';
const FPS_SAMPLE_INTERVAL_MS = 10_000;

type Primitive = string | number | boolean | null | undefined;
type EventProperties = Record<string, Primitive>;

type SessionState = {
  startedAt: number;
  gamesStarted: number;
  gamesFinished: number;
  totalPlaytimeSeconds: number;
};

type VisitorState = {
  firstSeen: string;
  lastSeen: string;
  lastReturnEventDate?: string;
};

export type AnalyticsEvent =
  | 'homepage_viewed'
  | 'game_page_viewed'
  | 'play_clicked'
  | 'game_started'
  | 'game_finished'
  | 'player_died'
  | 'new_high_score'
  | 'achievement_unlocked'
  | 'tutorial_started'
  | 'tutorial_completed'
  | 'leaderboard_opened'
  | 'share_clicked'
  | 'copied_link'
  | 'invite_friend'
  | 'game_crashed'
  | 'asset_failed_to_load'
  | 'failed_network_request'
  | 'javascript_error'
  | 'game_loaded'
  | 'game_became_playable'
  | 'game_fps_sampled'
  | 'session_started'
  | 'session_metrics'
  | 'user_returned'
  | 'user_logged_in'
  | 'user_registered'
  | 'user_logged_out';

export type EmbeddedAnalyticsEvent =
  | 'game_started'
  | 'game_finished'
  | 'player_died'
  | 'new_high_score'
  | 'achievement_unlocked'
  | 'tutorial_started'
  | 'tutorial_completed'
  | 'game_became_playable'
  | 'game_fps_sampled'
  | 'game_crashed'
  | 'asset_failed_to_load'
  | 'failed_network_request';

export type EmbeddedAnalyticsMessage = {
  type: 'peytzgames:analytics';
  event: EmbeddedAnalyticsEvent;
  properties?: EventProperties;
};

let initialized = false;
let sessionMetricsBound = false;
let diagnosticsBound = false;
let fpsStop: (() => void) | undefined;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function safeJsonParse<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function storageId(): string {
  const existing = localStorage.getItem(ANONYMOUS_ID_KEY);
  if (existing) return existing;
  const id =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `anon_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(ANONYMOUS_ID_KEY, id);
  return id;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const fromMs = Date.parse(`${from}T00:00:00Z`);
  const toMs = Date.parse(`${to}T00:00:00Z`);
  return Math.max(0, Math.round((toMs - fromMs) / 86_400_000));
}

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  if (window.innerWidth < 768 && coarsePointer) return 'mobile';
  if (window.innerWidth < 1024 && coarsePointer) return 'tablet';
  return 'desktop';
}

function campaignProperties(): EventProperties {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source'),
    utm_medium: params.get('utm_medium'),
    utm_campaign: params.get('utm_campaign'),
    utm_term: params.get('utm_term'),
    utm_content: params.get('utm_content'),
  };
}

function sanitizedUrl(value: string): string {
  try {
    const url = new URL(value, window.location.href);
    return `${url.origin}${url.pathname}`;
  } catch {
    return value.split('?')[0].split('#')[0];
  }
}

function capture(event: AnalyticsEvent, properties: EventProperties = {}): void {
  if (!initialized) return;
  posthog.capture(event, properties);
}

function sessionState(): SessionState {
  const stored = safeJsonParse<SessionState>(sessionStorage.getItem(SESSION_KEY));
  if (stored) return stored;
  const next = {
    startedAt: Date.now(),
    gamesStarted: 0,
    gamesFinished: 0,
    totalPlaytimeSeconds: 0,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
  capture('session_started');
  return next;
}

function updateSession(update: Partial<SessionState>): SessionState {
  const state = { ...sessionState(), ...update };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  return state;
}

function captureSessionMetrics(): void {
  const state = sessionState();
  capture('session_metrics', {
    session_duration_seconds: Math.max(
      0,
      Math.round((Date.now() - state.startedAt) / 1000),
    ),
    games_per_session: state.gamesStarted,
    average_playtime_seconds:
      state.gamesFinished > 0
        ? Math.round(state.totalPlaytimeSeconds / state.gamesFinished)
        : 0,
  });
}

function bindSessionMetrics(): void {
  if (sessionMetricsBound) return;
  sessionMetricsBound = true;
  sessionState();
  window.addEventListener('pagehide', captureSessionMetrics);
}

function trackReturnVisit(): void {
  const date = today();
  const visitor = safeJsonParse<VisitorState>(localStorage.getItem(VISITOR_KEY));
  if (!visitor) {
    localStorage.setItem(
      VISITOR_KEY,
      JSON.stringify({ firstSeen: date, lastSeen: date } satisfies VisitorState),
    );
    posthog.people.set_once({ first_seen_date: date });
    posthog.people.set({ last_seen_date: date, is_returning_user: false });
    return;
  }

  const daysSinceLastVisit = daysBetween(visitor.lastSeen, date);
  const isReturning = daysBetween(visitor.firstSeen, date) > 0;
  posthog.people.set({ last_seen_date: date, is_returning_user: isReturning });

  if (daysSinceLastVisit > 0 && visitor.lastReturnEventDate !== date) {
    capture('user_returned', {
      days_since_last_visit: daysSinceLastVisit,
      days_since_first_visit: daysBetween(visitor.firstSeen, date),
      returned_tomorrow: daysSinceLastVisit === 1,
    });
    visitor.lastReturnEventDate = date;
  }
  visitor.lastSeen = date;
  localStorage.setItem(VISITOR_KEY, JSON.stringify(visitor));
}

function bindDiagnostics(apiHost: string): void {
  if (diagnosticsBound) return;
  diagnosticsBound = true;

  window.addEventListener('error', (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement) {
      trackAssetFailedToLoad(
        sanitizedUrl(target.currentSrc || target.src),
        'img',
      );
      return;
    }
    if (target instanceof HTMLScriptElement) {
      trackAssetFailedToLoad(sanitizedUrl(target.src), 'script');
      return;
    }
    if (target instanceof HTMLLinkElement) {
      trackAssetFailedToLoad(sanitizedUrl(target.href), 'link');
      return;
    }
    trackJavaScriptError(event.message || 'Unknown JavaScript error', {
      source: event.filename ? sanitizedUrl(event.filename) : undefined,
      line: event.lineno,
      column: event.colno,
    });
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : String(event.reason ?? 'Unhandled promise rejection');
    trackJavaScriptError(reason, { error_type: 'unhandledrejection' });
  });

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    const request = args[0];
    const requestUrl =
      typeof request === 'string'
        ? request
        : request instanceof URL
          ? request.href
          : request.url;
    const method =
      args[1]?.method ??
      (request instanceof Request ? request.method : 'GET');
    try {
      const response = await originalFetch(...args);
      if (!response.ok && !requestUrl.startsWith(apiHost)) {
        trackFailedNetworkRequest(requestUrl, response.status, method);
      }
      return response;
    } catch (error) {
      if (!requestUrl.startsWith(apiHost)) {
        trackFailedNetworkRequest(
          requestUrl,
          0,
          method,
          error instanceof Error ? error.message : String(error),
        );
      }
      throw error;
    }
  };
}

export function initAnalytics(): boolean {
  if (!isBrowser()) return false;
  if (initialized) return true;

  const apiKey = import.meta.env.PUBLIC_POSTHOG_KEY;
  const apiHost = import.meta.env.PUBLIC_POSTHOG_HOST;
  if (!apiKey || !apiHost) {
    if (import.meta.env.DEV) {
      console.info(
        '[analytics] PostHog disabled: set PUBLIC_POSTHOG_KEY and PUBLIC_POSTHOG_HOST.',
      );
    }
    return false;
  }

  const anonymousId = storageId();
  posthog.init(apiKey, {
    api_host: apiHost,
    defaults: '2025-11-30',
    bootstrap: { distinctID: anonymousId },
    persistence: 'localStorage+cookie',
    capture_pageview: true,
    capture_pageleave: true,
    capture_exceptions: true,
    capture_performance: { web_vitals: true },
    disable_session_recording: false,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector:
        '[data-analytics-sensitive], [data-private], .ph-mask, [autocomplete="cc-number"], [autocomplete="cc-csc"]',
      blockSelector:
        'input[type="password"], [data-analytics-block], .ph-no-capture',
      recordCrossOriginIframes: false,
    },
    loaded: () => {
      initialized = true;
      posthog.register({
        anonymous_visitor_id: anonymousId,
        landing_page: `${window.location.origin}${window.location.pathname}`,
        initial_referrer: document.referrer || 'direct',
        device_type: getDeviceType(),
        screen_width: window.screen.width,
        screen_height: window.screen.height,
        viewport_width: window.innerWidth,
        viewport_height: window.innerHeight,
        ...campaignProperties(),
      });
      trackReturnVisit();
      bindSessionMetrics();
      bindDiagnostics(apiHost);
    },
  });

  // init is synchronous in the browser; this keeps calls immediately following
  // initAnalytics() available even if a future SDK version defers `loaded`.
  initialized = true;
  return true;
}

export function trackPageContext(): void {
  if (!initAnalytics()) return;
  if (window.location.pathname === '/') trackHomepageViewed();
}

export function trackHomepageViewed(): void {
  capture('homepage_viewed', {
    landing_page: `${window.location.origin}${window.location.pathname}`,
    referrer: document.referrer || 'direct',
    ...campaignProperties(),
  });
}

export function trackGamePageViewed(gameName: string): void {
  capture('game_page_viewed', { game_name: gameName });
}

export function trackPlayClicked(gameName: string): void {
  capture('play_clicked', { game_name: gameName });
}

export function trackGameStarted(
  gameName: string,
  properties: EventProperties = {},
): void {
  const state = sessionState();
  updateSession({ gamesStarted: state.gamesStarted + 1 });
  capture('game_started', { game_name: gameName, ...properties });
}

export function trackGameFinished(
  gameName: string,
  score: number,
  durationSeconds: number,
  levelReached?: number,
): void {
  const state = sessionState();
  updateSession({
    gamesFinished: (state.gamesFinished ?? 0) + 1,
    totalPlaytimeSeconds: state.totalPlaytimeSeconds + durationSeconds,
  });
  capture('game_finished', {
    game_name: gameName,
    score,
    duration_seconds: durationSeconds,
    level_reached: levelReached,
  });
}

export function trackPlayerDied(
  gameName: string,
  level: number,
  cause: string,
): void {
  capture('player_died', { game_name: gameName, level, cause });
}

export function trackNewHighScore(gameName: string, score: number): void {
  capture('new_high_score', { game_name: gameName, score });
}

export function trackAchievement(
  gameName: string,
  achievement: string,
): void {
  capture('achievement_unlocked', { game_name: gameName, achievement });
}

export function trackTutorialStarted(gameName: string): void {
  capture('tutorial_started', { game_name: gameName });
}

export function trackTutorialCompleted(gameName: string): void {
  capture('tutorial_completed', { game_name: gameName });
}

export function trackLeaderboardOpened(gameName: string): void {
  capture('leaderboard_opened', { game_name: gameName });
}

export function trackShare(platform: string): void {
  capture('share_clicked', { platform });
}

export function trackCopiedLink(): void {
  capture('copied_link');
}

export function trackInviteFriend(): void {
  capture('invite_friend');
}

export function trackGameCrashed(gameName: string, error: string): void {
  capture('game_crashed', { game_name: gameName, error });
}

export function trackAssetFailedToLoad(
  assetUrl: string,
  assetType?: string,
  gameName?: string,
): void {
  capture('asset_failed_to_load', {
    asset_url: sanitizedUrl(assetUrl),
    asset_type: assetType,
    game_name: gameName,
  });
}

export function trackFailedNetworkRequest(
  requestUrl: string,
  status: number,
  method = 'GET',
  error?: string,
  gameName?: string,
): void {
  capture('failed_network_request', {
    request_url: sanitizedUrl(requestUrl),
    status,
    method,
    error,
    game_name: gameName,
  });
}

export function trackJavaScriptError(
  error: string,
  properties: EventProperties = {},
): void {
  capture('javascript_error', { error, ...properties });
}

export function trackGameLoaded(gameName: string, loadTimeMs: number): void {
  capture('game_loaded', {
    game_name: gameName,
    game_load_time_ms: Math.round(loadTimeMs),
  });
}

export function trackTimeUntilPlayable(
  gameName: string,
  timeUntilPlayableMs: number,
): void {
  capture('game_became_playable', {
    game_name: gameName,
    time_until_playable_ms: Math.round(timeUntilPlayableMs),
  });
}

export function trackFps(gameName: string, fps: number): void {
  capture('game_fps_sampled', { game_name: gameName, fps: Math.round(fps) });
}

export function startFpsSampling(gameName: string): () => void {
  fpsStop?.();
  let frameCount = 0;
  let sampleStartedAt = performance.now();
  let animationFrame = 0;
  let stopped = false;

  const countFrame = (now: number) => {
    if (stopped) return;
    frameCount += 1;
    const elapsed = now - sampleStartedAt;
    if (elapsed >= FPS_SAMPLE_INTERVAL_MS) {
      trackFps(gameName, (frameCount * 1000) / elapsed);
      frameCount = 0;
      sampleStartedAt = now;
    }
    animationFrame = requestAnimationFrame(countFrame);
  };
  animationFrame = requestAnimationFrame(countFrame);
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(animationFrame);
  };
  fpsStop = stop;
  return stop;
}

export function trackUserLoggedIn(): void {
  capture('user_logged_in');
}

export function trackUserRegistered(): void {
  capture('user_registered');
}

export function trackUserLoggedOut(): void {
  capture('user_logged_out');
}

export function identifyUser(
  userId: string,
  properties: EventProperties = {},
): void {
  if (!initAnalytics()) return;
  // PostHog aliases the current anonymous distinct ID to this account ID,
  // preserving pre-sign-up activity in the same person history.
  posthog.identify(userId, properties);
}

export function resetUser(): void {
  if (!initialized) return;
  posthog.reset();
  localStorage.removeItem(ANONYMOUS_ID_KEY);
  const anonymousId = storageId();
  posthog.identify(anonymousId);
  posthog.register({ anonymous_visitor_id: anonymousId });
}

export function isFeatureEnabled(flagKey: string): boolean {
  return initialized ? posthog.isFeatureEnabled(flagKey) === true : false;
}

export function getFeatureFlag(
  flagKey: string,
): boolean | string | undefined {
  return initialized ? posthog.getFeatureFlag(flagKey) : undefined;
}

export function onFeatureFlags(callback: () => void): () => void {
  if (!initAnalytics()) return () => undefined;
  return posthog.onFeatureFlags(callback);
}

export function handleEmbeddedAnalyticsMessage(
  message: unknown,
  gameName: string,
): boolean {
  if (
    !message ||
    typeof message !== 'object' ||
    (message as Partial<EmbeddedAnalyticsMessage>).type !==
      'peytzgames:analytics'
  ) {
    return false;
  }

  const { event, properties = {} } = message as EmbeddedAnalyticsMessage;
  switch (event) {
    case 'game_started':
      // The bridge emits this from the game's real start control, after the
      // game page view. Capturing both events here preserves the requested
      // Game Page → Play Clicked → Game Started funnel ordering.
      trackPlayClicked(gameName);
      trackGameStarted(gameName, properties);
      break;
    case 'game_finished':
      trackGameFinished(
        gameName,
        Number(properties.score ?? 0),
        Number(properties.duration_seconds ?? 0),
        properties.level_reached === undefined
          ? undefined
          : Number(properties.level_reached),
      );
      break;
    case 'player_died':
      trackPlayerDied(
        gameName,
        Number(properties.level ?? 0),
        String(properties.cause ?? 'unknown'),
      );
      break;
    case 'new_high_score':
      trackNewHighScore(gameName, Number(properties.score ?? 0));
      break;
    case 'achievement_unlocked':
      trackAchievement(gameName, String(properties.achievement ?? 'unknown'));
      break;
    case 'tutorial_started':
      trackTutorialStarted(gameName);
      break;
    case 'tutorial_completed':
      trackTutorialCompleted(gameName);
      break;
    case 'game_became_playable':
      trackTimeUntilPlayable(
        gameName,
        Number(properties.time_until_playable_ms ?? 0),
      );
      break;
    case 'game_fps_sampled':
      trackFps(gameName, Number(properties.fps ?? 0));
      break;
    case 'game_crashed':
      trackGameCrashed(gameName, String(properties.error ?? 'Unknown error'));
      break;
    case 'asset_failed_to_load':
      trackAssetFailedToLoad(
        String(properties.asset_url ?? 'unknown'),
        properties.asset_type
          ? String(properties.asset_type)
          : undefined,
        gameName,
      );
      break;
    case 'failed_network_request':
      trackFailedNetworkRequest(
        String(properties.request_url ?? 'unknown'),
        Number(properties.status ?? 0),
        String(properties.method ?? 'GET'),
        properties.error ? String(properties.error) : undefined,
        gameName,
      );
      break;
    default:
      return false;
  }
  return true;
}
