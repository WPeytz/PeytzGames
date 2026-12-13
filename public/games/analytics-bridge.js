/**
 * Shared analytics bridge for standalone games.
 *
 * This file never talks to PostHog directly. It reports a small, stable event
 * contract to the PeytzGames host page, where src/lib/analytics.ts validates
 * and captures it. New games should call these helpers at their real lifecycle
 * boundaries instead of importing an analytics vendor.
 */
(() => {
  'use strict';

  const bootedAt = performance.now();
  const targetOrigin = window.location.origin;
  const post = (event, properties = {}) => {
    if (window.parent === window) return;
    window.parent.postMessage(
      { type: 'peytzgames:analytics', event, properties },
      targetOrigin,
    );
  };

  const safeUrl = (value) => {
    try {
      const url = new URL(value, window.location.href);
      return `${url.origin}${url.pathname}`;
    } catch {
      return String(value).split('?')[0].split('#')[0];
    }
  };

  window.PeytzGameAnalytics = Object.freeze({
    started: (properties) => post('game_started', properties),
    finished: (score, durationSeconds, levelReached) =>
      post('game_finished', {
        score,
        duration_seconds: durationSeconds,
        level_reached: levelReached,
      }),
    died: (level, cause) => post('player_died', { level, cause }),
    highScore: (score) => post('new_high_score', { score }),
    achievement: (achievement) =>
      post('achievement_unlocked', { achievement }),
    tutorialStarted: () => post('tutorial_started'),
    tutorialCompleted: () => post('tutorial_completed'),
    playable: () =>
      post('game_became_playable', {
        time_until_playable_ms: performance.now() - bootedAt,
      }),
    crashed: (error) => post('game_crashed', { error: String(error) }),
  });

  window.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (
        target instanceof HTMLImageElement ||
        target instanceof HTMLScriptElement ||
        target instanceof HTMLLinkElement
      ) {
        post('asset_failed_to_load', {
          asset_url: safeUrl(target.currentSrc || target.src || target.href),
          asset_type: target.tagName.toLowerCase(),
        });
        return;
      }
      post('game_crashed', {
        error: event.message || 'Unknown JavaScript error',
      });
    },
    true,
  );

  window.addEventListener('unhandledrejection', (event) => {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : String(event.reason ?? 'Unhandled promise rejection');
    post('game_crashed', { error: reason });
  });

  const originalFetch = window.fetch?.bind(window);
  if (originalFetch) {
    window.fetch = async (...args) => {
      const request = args[0];
      const url =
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
        if (!response.ok) {
          post('failed_network_request', {
            request_url: safeUrl(url),
            method,
            status: response.status,
          });
        }
        return response;
      } catch (error) {
        post('failed_network_request', {
          request_url: safeUrl(url),
          method,
          status: 0,
          error: error instanceof Error ? error.message : String(error),
        });
        throw error;
      }
    };
  }

  let frames = 0;
  let sampleStartedAt = performance.now();
  const sampleFps = (now) => {
    frames += 1;
    const elapsed = now - sampleStartedAt;
    if (elapsed >= 10_000) {
      if (!document.hidden) {
        post('game_fps_sampled', { fps: (frames * 1000) / elapsed });
      }
      frames = 0;
      sampleStartedAt = now;
    }
    requestAnimationFrame(sampleFps);
  };
  requestAnimationFrame(sampleFps);

  window.addEventListener('load', () => {
    window.PeytzGameAnalytics.playable();
  }, { once: true });
})();
