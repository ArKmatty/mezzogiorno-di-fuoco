'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - error.js
   Centralized error handling with logging, user-friendly messages,
   and fallback mechanisms.
   ============================================================ */

const ErrorHandler = (function () {
  // Error categories
  const CATEGORY = {
    AUDIO: 'audio',
    STORAGE: 'storage',
    RENDER: 'render',
    NETWORK: 'network',
    GAMEPLAY: 'gameplay',
    UNKNOWN: 'unknown'
  };

  // Error severity levels
  const SEVERITY = {
    LOW: 'low',       // Recoverable, fallback available
    MEDIUM: 'medium', // Recoverable but may affect gameplay
    HIGH: 'high',     // Critical, may need reload
    CRITICAL: 'critical' // App-breaking
  };

  // Error log storage (in-memory, limited size)
  const MAX_LOG_ENTRIES = 50;
  const errorLog = [];

  // User-facing message map
  const USER_MESSAGES = {
    // Audio errors
    'audio-context-creation': 'Audio non disponibile. Il gioco funzionerà senza suoni.',
    'audio-context-suspended': 'Audio sospeso. Clicca per riattivare.',
    'audio-decode': 'Errore caricamento audio. Alcuni suoni potrebbero mancare.',
    'audio-playback': 'Impossibile riprodurre suono.',

    // Storage errors
    'storage-quota-exceeded': 'Spazio esaurito. Impossibile salvare la partita.',
    'storage-unavailable': 'Salvataggio non disponibile. I progressi non verranno salvati.',
    'storage-corrupt': 'Salvataggio corrotto. Si riparte da zero.',
    'storage-parse': 'Errore lettura salvataggio.',

    // Render errors
    'image-load-failed': 'Immagine non caricata. Verrà usata grafica di fallback.',
    'canvas-context': 'Canvas non supportato. Il gioco potrebbe non funzionare.',
    'sprite-missing': 'Sprite mancante. Grafica semplificata.',

    // Gameplay errors
    'save-failed': 'Salvataggio fallito. Riprova più tardi.',
    'load-failed': 'Caricamento fallito. Nuova partita avviata.',
    'init-failed': 'Errore inizializzazione. Ricarica la pagina.',

    // Generic
    'unknown': 'Si è verificato un errore imprevisto.'
  };

  // Format error for logging
  function formatError(error, context = {}) {
    return {
      timestamp: new Date().toISOString(),
      message: error.message || String(error),
      name: error.name || 'Error',
      stack: error.stack || '',
      category: context.category || CATEGORY.UNKNOWN,
      severity: context.severity || SEVERITY.MEDIUM,
      context: context.extra || {},
      userMessage: getUserMessage(context.category, error.message)
    };
  }

  // Get user-friendly message
  function getUserMessage(category, originalMessage) {
    // Try to match specific error patterns
    const msg = originalMessage ? originalMessage.toLowerCase() : '';

    if (category === CATEGORY.AUDIO) {
      if (msg.includes('audio context') || msg.includes('audiocontext')) {
        return USER_MESSAGES['audio-context-creation'];
      }
      if (msg.includes('suspended')) return USER_MESSAGES['audio-context-suspended'];
      if (msg.includes('decode')) return USER_MESSAGES['audio-decode'];
      return USER_MESSAGES['audio-playback'];
    }

    if (category === CATEGORY.STORAGE) {
      if (msg.includes('quota') || msg.includes('exceeded')) return USER_MESSAGES['storage-quota-exceeded'];
      if (msg.includes('unavailable') || msg.includes('not available') || msg.includes('not supported')) return USER_MESSAGES['storage-unavailable'];
      if (msg.includes('corrupt') || msg.includes('corrotto')) return USER_MESSAGES['storage-corrupt'];
      if (msg.includes('parse') || msg.includes('json')) return USER_MESSAGES['storage-parse'];
      return USER_MESSAGES['save-failed'];
    }

    if (category === CATEGORY.RENDER) {
      if (msg.includes('image') || msg.includes('img') || msg.includes('sprite')) return USER_MESSAGES['image-load-failed'];
      if (msg.includes('canvas') || msg.includes('context')) return USER_MESSAGES['canvas-context'];
      return USER_MESSAGES['sprite-missing'];
    }

    return USER_MESSAGES['unknown'];
  }

  // Log error to console and internal log
  function logError(error, context = {}) {
    const formatted = formatError(error, context);
    errorLog.push(formatted);

    // Trim log if too large
    if (errorLog.length > MAX_LOG_ENTRIES) {
      errorLog.shift();
    }

    // Console logging with appropriate level
    const prefix = `[MDF:${formatted.category.toUpperCase()}]`;
    switch (formatted.severity) {
      case SEVERITY.LOW:
        console.info(prefix, formatted.userMessage, formatted.context);
        break;
      case SEVERITY.MEDIUM:
        console.warn(prefix, formatted.userMessage, formatted.context);
        break;
      case SEVERITY.HIGH:
      case SEVERITY.CRITICAL:
        console.error(prefix, formatted.message, formatted.stack, formatted.context);
        break;
    }

    return formatted;
  }

  // Public API
  return {
    CATEGORY,
    SEVERITY,

    // Main error handler - wraps try/catch blocks
    handle: function (fn, context = {}) {
      try {
        return fn();
      } catch (e) {
        logError(e, context);
        return context.fallback !== undefined ? context.fallback : null;
      }
    },

    // Async error handler for promises
    handleAsync: async function (promise, context = {}) {
      try {
        return await promise;
      } catch (e) {
        logError(e, context);
        return context.fallback !== undefined ? context.fallback : null;
      }
    },

    // Wrap a function with error handling
    wrap: function (fn, context = {}) {
      return function (...args) {
        try {
          return fn.apply(this, args);
        } catch (e) {
          logError(e, { ...context, extra: { args } });
          return context.fallback !== undefined ? context.fallback : null;
        }
      };
    },

    // Wrap async function
    wrapAsync: function (fn, context = {}) {
      return async function (...args) {
        try {
          return await fn.apply(this, args);
        } catch (e) {
          logError(e, { ...context, extra: { args } });
          return context.fallback !== undefined ? context.fallback : null;
        }
      };
    },

    // Log error manually
    log: logError,

    // Get error log
    getLog: function () {
      return [...errorLog];
    },

    // Clear error log
    clearLog: function () {
      errorLog.length = 0;
    },

    // Show user-friendly message (could be hooked to UI)
    showUserMessage: function (formattedError) {
      // In a real implementation, this would show a toast/notification
      // For now, we just ensure it's logged
      console.info('[USER MESSAGE]', formattedError.userMessage);
      return formattedError.userMessage;
    },

    // Check if error is recoverable
    isRecoverable: function (formattedError) {
      return formattedError.severity === SEVERITY.LOW || formattedError.severity === SEVERITY.MEDIUM;
    },

    // Audio-specific helpers
    audio: {
      // Check if WebAudio is available
      isAvailable: function () {
        return !!(window.AudioContext || window.webkitAudioContext);
      },

      // Get fallback for audio init
      getInitFallback: function () {
        return {
          play: function () {},
          stop: function () {},
          setVolume: function () {},
          toggleMute: function () { return false; },
          changeVolume: function () { return { volume: 1, muted: false }; },
          playShot: function () {},
          playMusic: function () {},
          playAmbience: function () {}
        };
      }
    },

    // Storage-specific helpers
    storage: {
      // Check if localStorage is available
      isAvailable: function () {
        try {
          const test = '__storage_test__';
          window.localStorage.setItem(test, test);
          window.localStorage.removeItem(test);
          return true;
        } catch (e) {
          return false;
        }
      },

      // Safe getItem
      getItem: function (key, fallback = null) {
        try {
          const item = window.localStorage.getItem(key);
          return item !== null ? item : fallback;
        } catch (e) {
          logError(e, { category: CATEGORY.STORAGE, severity: SEVERITY.LOW, extra: { key, operation: 'getItem' } });
          return fallback;
        }
      },

      // Safe setItem with quota handling
      setItem: function (key, value) {
        try {
          window.localStorage.setItem(key, value);
          return true;
        } catch (e) {
          const isQuota = e.name === 'QuotaExceededError' || e.code === 22;
          logError(e, {
            category: CATEGORY.STORAGE,
            severity: isQuota ? SEVERITY.HIGH : SEVERITY.MEDIUM,
            extra: { key, operation: 'setItem', isQuota }
          });
          return false;
        }
      },

      // Safe removeItem
      removeItem: function (key) {
        try {
          window.localStorage.removeItem(key);
          return true;
        } catch (e) {
          logError(e, { category: CATEGORY.STORAGE, severity: SEVERITY.LOW, extra: { key, operation: 'removeItem' } });
          return false;
        }
      }
    },

    // Render-specific helpers
    render: {
      // Safe image loading with fallback
      loadImage: function (src, fallbackSrc = null) {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => {
            logError(new Error(`Failed to load image: ${src}`), {
              category: CATEGORY.RENDER,
              severity: SEVERITY.LOW,
              extra: { src, fallbackSrc }
            });
            if (fallbackSrc) {
              const fallback = new Image();
              fallback.onload = () => resolve(fallback);
              fallback.onerror = () => resolve(null);
              fallback.src = fallbackSrc;
            } else {
              resolve(null);
            }
          };
          img.src = src;
        });
      },

      // Check if image is ready
      isReady: function (img) {
        return !!(img && img.complete && img.naturalWidth > 0);
      }
    }
  };
})();

// Export for module systems (if needed)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ErrorHandler;
}

// ---------------- Global error handlers ----------------
(function installGlobalHandlers() {
  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', function (event) {
    const err = event.reason || new Error('Promise rejection');
    const formatted = ErrorHandler.log(err instanceof Error ? err : new Error(String(err)), {
      category: ErrorHandler.CATEGORY.GAMEPLAY,
      severity: ErrorHandler.SEVERITY.MEDIUM,
      extra: { type: 'unhandledrejection' }
    });
    // Prevent default browser handling
    event.preventDefault();
  });

  // Uncaught errors
  window.addEventListener('error', function (event) {
    const err = event.error || new Error(event.message || 'Uncaught error');
    ErrorHandler.log(err, {
      category: ErrorHandler.CATEGORY.GAMEPLAY,
      severity: ErrorHandler.SEVERITY.HIGH,
      extra: {
        type: 'uncaught',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      }
    });
  });
})();