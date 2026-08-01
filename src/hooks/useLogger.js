/**
 * =============================================================================
 * 📊 useLogger — Structured Frontend Observability Hook
 * =============================================================================
 * - Dev mode: outputs colored, prefixed console messages
 * - Prod mode: all methods are no-ops (zero console noise for end users)
 * - Consistent [SFT:ModuleName] prefix for easy DevTools filtering
 *
 * Usage:
 *   const logger = useLogger('LoginPage');
 *   logger.info('User submitted form', { username });
 *   logger.error('Login failed', { status: err.response?.status });
 * =============================================================================
 */

import { useMemo } from 'react';

const IS_DEV =
  import.meta.env.VITE_APP_ENV !== 'production' &&
  import.meta.env.MODE !== 'production';

const LOG_LEVEL = import.meta.env.VITE_LOG_LEVEL ?? 'debug';

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const currentLevel = LOG_LEVELS[LOG_LEVEL] ?? 0;

const STYLES = {
  debug: 'color:#a78bfa;font-weight:bold',  // purple
  info:  'color:#38bdf8;font-weight:bold',  // sky
  warn:  'color:#fb923c;font-weight:bold',  // orange
  error: 'color:#f87171;font-weight:bold',  // red
};

/** Create a no-op logger for production */
const noop = () => {};
const noopLogger = { debug: noop, info: noop, warn: noop, error: noop };

/**
 * @param {string} moduleName - component or module name for log prefix
 * @returns {{ debug, info, warn, error }}
 */
const useLogger = (moduleName = 'App') => {
  return useMemo(() => {
    if (!IS_DEV) return noopLogger;

    const prefix = `[SFT:${moduleName}]`;

    const makeLogger = (level, fn) => {
      const levelNum = LOG_LEVELS[level] ?? 0;
      if (levelNum < currentLevel) return noop;
      return (message, data) => {
        if (data !== undefined) {
          fn(`%c${prefix} ${message}`, STYLES[level], data);
        } else {
          fn(`%c${prefix} ${message}`, STYLES[level]);
        }
      };
    };

    return {
      debug: makeLogger('debug', console.info),
      info:  makeLogger('info',  console.info),
      warn:  makeLogger('warn',  console.warn),
      error: makeLogger('error', console.error),
    };
  }, [moduleName]);
};

export default useLogger;
