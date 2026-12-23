'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - state.js
   State management module wrapping the global G object with
   action-based mutations, selectors, subscriptions, and validation.
   ============================================================ */

(function () {
  // Internal reference to G (will be set from core.js)
  let _G = null;

  // Subscription system for reactive UI updates
  const _subscribers = new Map(); // key -> Set of callbacks
  let _batchDepth = 0; // for batched updates (must be let, not const)
  const _pendingNotifications = new Set(); // keys that changed during batch

  // Action history for debugging (optional, limited size)
  const _actionHistory = [];
  const MAX_HISTORY = 50;

  // Validation schemas for critical state paths
  const _validators = new Map();

  // ---- Internal Helpers ----

  function _clone(obj) {
    if (obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) return obj.map(_clone);
    if (typeof obj === 'object') {
      const out = {};
      for (const k in obj) out[k] = _clone(obj[k]);
      return out;
    }
    return obj;
  }

  function _deepEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null) return false;
    if (typeof a !== 'object' || typeof b !== 'object') return a === b;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keysA = Object.keys(a), keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const k of keysA) if (!_deepEqual(a[k], b[k])) return false;
    return true;
  }

  function _getPath(obj, path) {
    if (!path) return obj;
    const parts = path.split('.');
    let cur = obj;
    for (const p of parts) {
      if (cur === null || cur === undefined) return undefined;
      cur = cur[p];
    }
    return cur;
  }

  function _setPath(obj, path, value) {
    if (!path) return value;
    const parts = path.split('.');
    const root = _clone(obj);
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (cur[p] === null || cur[p] === undefined) cur[p] = {};
      else cur[p] = _clone(cur[p]);
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = value;
    return root;
  }

  // Mutates obj in place for synchronization with window.G
  function _setPathDirect(obj, path, value) {
    if (!path) return;
    const parts = path.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (cur[p] === null || cur[p] === undefined) cur[p] = {};
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function _notifySubscribers(key) {
    if (_batchDepth > 0) {
      _pendingNotifications.add(key);
      return;
    }
    const subs = _subscribers.get(key);
    if (subs) {
      const value = _getPath(_G, key);
      subs.forEach(cb => {
        try { cb(value, _G); } catch (e) { console.error('State subscriber error:', e); }
      });
    }
    // Also notify wildcard subscribers
    const wild = _subscribers.get('*');
    if (wild) {
      wild.forEach(cb => {
        try { cb(_G); } catch (e) { console.error('State subscriber error:', e); }
      });
    }
  }

  function _flushPendingNotifications() {
    _pendingNotifications.forEach(key => {
      const subs = _subscribers.get(key);
      if (subs) {
        const value = _getPath(_G, key);
        subs.forEach(cb => {
          try { cb(value, _G); } catch (e) { console.error('State subscriber error:', e); }
        });
      }
    });
    _pendingNotifications.clear();
  }

  function _validateState() {
    const errors = [];
    for (const [path, validator] of _validators) {
      const value = _getPath(_G, path);
      const result = validator(value, _G);
      if (result !== true) {
        errors.push({ path, message: result || 'Validation failed' });
      }
    }
    return errors;
  }

  // ---- Public API ----

  /**
   * Initialize the state module with the global G object.
   * Must be called once at startup from core.js.
   */
  function initState(G) {
    _G = G;
    // Register default validators
    registerValidator('player.hp', (v) => typeof v === 'number' && v >= 0 && v <= (_G?.player?.maxHp || 999) ? true : 'player.hp must be valid number');
    registerValidator('player.maxHp', (v) => typeof v === 'number' && v > 0 ? true : 'player.maxHp must be positive');
    registerValidator('floor', (v) => typeof v === 'number' && v >= 1 && v <= 3 ? true : 'floor must be 1-3');
    registerValidator('enemies', (v) => Array.isArray(v) ? true : 'enemies must be array');
    registerValidator('state', (v) => typeof v === 'string' && ['menu', 'playing', 'transitionIn', 'transitionOut', 'hub', 'shop', 'loot', 'paused', 'gameover', 'victory', 'help', 'pausedHelp', 'pausedKeys'].includes(v) ? true : 'invalid game state');
  }

  /**
   * Get the raw G object (for backward compatibility and debug).
   */
  function getRaw() {
    return _G;
  }

  /**
   * Get a value from state by dot-notation path.
   * @param {string} path - e.g. 'player.hp', 'enemies', 'floor'
   * @returns {any}
   */
  function get(path) {
    return _getPath(_G, path);
  }

  /**
   * Set a value in state by dot-notation path (mutates G directly).
   * Use for simple direct mutations; prefer dispatch() for complex updates.
   * @param {string} path
   * @param {any} value
   * @returns {any} the new value
   */
  function set(path, value) {
    if (!_G) return value;
    const oldValue = _getPath(_G, path);
    if (_deepEqual(oldValue, value)) return value;
    // Mutate G directly in place to keep it in sync with window.G
    _setPathDirect(_G, path, value);
    _notifySubscribers(path);
    return value;
  }

  /**
   * Immutable update helper - returns new state object with path updated.
   * Does NOT mutate G. Use with dispatch() or assign result manually.
   * @param {object} state - current state (usually _G)
   * @param {string} path
   * @param {any} value
   * @returns {object} new state object
   */
  function update(state, path, value) {
    return _setPath(state, path, value);
  }

  /**
   * Immutable update for multiple paths at once.
   * @param {object} state
   * @param {object} updates - { 'path.to.value': newValue, ... }
   * @returns {object} new state object
   */
  function updateMany(state, updates) {
    let result = state;
    for (const [path, value] of Object.entries(updates)) {
      result = _setPath(result, path, value);
    }
    return result;
  }

  /**
   * Subscribe to changes at a specific path (or '*' for all changes).
   * @param {string} path - dot-notation path or '*'
   * @param {function} callback - (newValue, fullState) => void
   * @returns {function} unsubscribe function
   */
  function subscribe(path, callback) {
    if (!_subscribers.has(path)) _subscribers.set(path, new Set());
    _subscribers.get(path).add(callback);
    return () => {
      const subs = _subscribers.get(path);
      if (subs) subs.delete(callback);
    };
  }

  /**
   * Subscribe to multiple paths at once.
   * @param {string[]} paths
   * @param {function} callback - (changedPaths, fullState) => void
   * @returns {function} unsubscribe function
   */
  function subscribeMany(paths, callback) {
    const unsubs = paths.map(p => subscribe(p, () => callback(paths, _G)));
    return () => unsubs.forEach(u => u());
  }

  /**
   * Batch multiple state changes and notify subscribers once at the end.
   * @param {function} fn - function that performs multiple set() calls
   */
  function batch(fn) {
    _batchDepth++;
    try {
      fn();
    } finally {
      _batchDepth--;
      if (_batchDepth === 0) _flushPendingNotifications();
    }
  }

  /**
   * Create an action object for reducer-style updates.
   * @param {string} type - action type (e.g. 'PLAYER_HURT', 'ENEMY_KILLED')
   * @param {object} payload - action data
   * @returns {object} action object
   */
  function createAction(type, payload) {
    return { type, payload, timestamp: performance.now() };
  }

  /**
   * Reducer function - pure function that returns new state given action.
   * Extend this for custom action types.
   * @param {object} state
   * @param {object} action
   * @returns {object} new state
   */
  function reduce(state, action) {
    switch (action.type) {
      case 'PLAYER_HURT': {
        const { damage, x, y } = action.payload;
        const p = state.player;
        if (!p || p.dead) return state;
        const newHp = Math.max(0, p.hp - damage);
        const updates = {
          'player.hp': newHp,
          'player.iframe': CFG.player.hitIFrames,
          'player.hitFlash': 1,
          'player.canDodge': false,
          'player.kx': Math.cos(Math.atan2(p.y - y, p.x - x)) * CFG.player.knockback * 0.7,
          'player.ky': Math.sin(Math.atan2(p.y - y, p.x - x)) * CFG.player.knockback * 0.7,
          'shakeMag': CFG.shake.hurt,
          'shakeT': CFG.shake.hurtT,
          'shakeDur': CFG.shake.hurtT,
          'hurtFlash': 0.5,
          'hitstop': Math.max(state.hitstop || 0, 0.055),
        };
        if (newHp <= 0) {
          updates['player.dead'] = true;
          updates['player.hp'] = 0;
          updates['deathT'] = 0;
          updates['hurtFlash'] = 0.7;
          updates['hitstop'] = Math.max(state.hitstop || 0, 0.12);
        }
        return updateMany(state, updates);
      }

      case 'PLAYER_HEAL': {
        const { amount } = action.payload;
        const p = state.player;
        if (!p || p.dead) return state;
        return update(state, 'player.hp', Math.min(p.maxHp, p.hp + amount));
      }

      case 'PLAYER_DODGE': {
        const p = state.player;
        if (!p || p.dead) return state;
        return updateMany(state, {
          'player.canDodge': false,
          'hudFlash': 0.45,
          'hitstop': Math.max(state.hitstop || 0, 0.028),
          'runStats.dodges': (state.runStats?.dodges || 0) + 1,
        });
      }

      case 'ENEMY_KILLED': {
        const { enemy, x, y } = action.payload;
        const updates = {
          'kills': (state.kills || 0) + 1,
          'runStats.kills': (state.runStats?.kills || 0) + 1,
        };
        if (enemy.type === 'elite') updates['runStats.eliteKills'] = (state.runStats?.eliteKills || 0) + 1;
        if (enemy.type === 'boss') updates['runStats.bossKills'] = (state.runStats?.bossKills || 0) + 1;
        return updateMany(state, updates);
      }

      case 'ROOM_CLEARED': {
        return updateMany(state, {
          'roomsCleared': (state.roomsCleared || 0) + 1,
          'roomsVisited': (state.roomsVisited || 0) + 1,
        });
      }

      case 'FLOOR_COMPLETE': {
        return updateMany(state, {
          'floor': state.floor + 1,
          'roomsCleared': 0,
        });
      }

      case 'ADD_CREDITS': {
        const { amount, x, y, silent } = action.payload;
        const updates = {
          'runCredits': (state.runCredits || 0) + amount,
          'creditFlash': 0.5,
        };
        return updateMany(state, updates);
      }

      case 'SET_GAME_STATE': {
        return update(state, 'state', action.payload.state);
      }

      case 'TOGGLE_MAP': {
        return update(state, 'mapOpen', !state.mapOpen);
      }

      case 'START_RUN': {
        const { daily } = action.payload || {};
        return updateMany(state, {
          state: 'playing',
          floor: 1,
          roomsCleared: 0,
          kills: 0,
          roomsVisited: 0,
          runCredits: 0,
          runTime: 0,
          runStats: { kills: 0, eliteKills: 0, dodges: 0, chests: 0, dodgeKills: 0, bossKills: 0 },
        });
      }

      case 'PLAYER_DASH': {
        return updateMany(state, {
          'player.rollT': CFG.player.rollTime,
          'player.rollIF': CFG.player.rollIFrames,
          'player.rollCD': CFG.player.rollTime + CFG.player.rollRecover + CFG.player.rollCooldown,
          'player.rollRecT': 0,
        });
      }

      default:
        return state;
    }
  }

  /**
   * Dispatch an action - runs reducer, updates G, notifies subscribers.
   * @param {object} action - from createAction()
   * @returns {object} the action that was dispatched
   */
  function dispatch(action) {
    if (!_G) return action;
    const oldG = _G;
    const newState = reduce(_G, action);
    if (newState !== _G) {
      // Compute changed paths before mutating, then apply in place to keep
      // the same G object as core.js and window.G.
      const changedPaths = _getChangedPaths(oldG, newState);
      changedPaths.forEach(p => {
        if (p === '*') return;
        _setPathDirect(oldG, p, _getPath(newState, p));
      });
      changedPaths.forEach(p => _notifySubscribers(p));
      // Record in history
      _actionHistory.push(action);
      if (_actionHistory.length > MAX_HISTORY) _actionHistory.shift();
      // Validate
      const errors = _validateState();
      if (errors.length > 0) {
        console.warn('State validation errors:', errors);
      }
    }
    return action;
  }

  function _getChangedPaths(oldState, newState) {
    const paths = new Set();
    function diff(obj1, obj2, prefix) {
      if (obj1 === obj2) return;
      if (!obj1 || !obj2 || typeof obj1 !== 'object' || typeof obj2 !== 'object') {
        paths.add(prefix || '*');
        return;
      }
      const keys = new Set([...Object.keys(obj1), ...Object.keys(obj2)]);
      for (const k of keys) {
        const p = prefix ? `${prefix}.${k}` : k;
        diff(obj1[k], obj2[k], p);
      }
    }
    diff(oldState, newState, '');
    return Array.from(paths);
  }

  /**
   * Register a validator for a state path.
   * @param {string} path
   * @param {function} validator - (value, fullState) => true | errorMessage
   */
  function registerValidator(path, validator) {
    _validators.set(path, validator);
  }

  /**
   * Run all validators and return errors.
   * @returns {Array<{path, message}>}
   */
  function validate() {
    return _validateState();
  }

  /**
   * Get action history for debugging.
   * @returns {Array}
   */
  function getHistory() {
    return [..._actionHistory];
  }

  /**
   * Clear action history.
   */
  function clearHistory() {
    _actionHistory.length = 0;
  }

  // ---- Selectors ----

  /**
   * Get player state summary.
   * @returns {object} { hp, maxHp, dead, weapon, active, ups, frenzyT, combo, position, aim }
   */
  function getPlayerState() {
    const p = _G?.player;
    if (!p) return null;
    return {
      hp: p.hp,
      maxHp: p.maxHp,
      dead: p.dead,
      weapon: p.wep?.[p.active]?.id || 'none',
      active: p.active,
      ups: p.ups ? { ...p.ups } : {},
      syn: p.syn ? { ...p.syn } : {},
      frenzyT: p.frenzyT || 0,
      combo: p.combo || 0,
      comboT: p.comboT || 0,
      position: { x: p.x, y: p.y },
      aim: p.aim,
      iframe: p.iframe || 0,
      rollT: p.rollT || 0,
      rollCD: p.rollCD || 0,
      rollIF: p.rollIF || 0,
      canDodge: p.canDodge || false,
      fireCD: p.fireCD || 0,
      hitFlash: p.hitFlash || 0,
      muzzleT: p.muzzleT || 0,
      muzzleA: p.muzzleA || 0,
      muzzleS: p.muzzleS || 1,
    };
  }

  /**
   * Get alive foes in current room (excludes dead, excludes boss if dead).
   * @returns {Array} enemy objects
   */
  function getRoomFoes() {
    if (!_G) return [];
    return _G.enemies.filter(e => !e.dead && e.type !== 'boss');
  }

  /**
   * Get all alive enemies including boss.
   * @returns {Array}
   */
  function getAllFoes() {
    if (!_G) return [];
    return _G.enemies.filter(e => !e.dead);
  }

  /**
   * Get boss if alive.
   * @returns {object|null}
   */
  function getBoss() {
    const b = _G?.boss;
    return (b && !b.dead) ? b : null;
  }

  /**
   * Get active visual effects (particles, rings, etc).
   * @returns {Array}
   */
  function getActiveEffects() {
    if (!_G) return [];
    return (_G.parts || []).filter(p => p.life > 0);
  }

  /**
   * Get active enemy bullets.
   * @returns {Array}
   */
  function getEnemyBullets() {
    if (!_G) return [];
    return _G.eb || [];
  }

  /**
   * Get active player bullets.
   * @returns {Array}
   */
  function getPlayerBullets() {
    if (!_G) return [];
    return _G.pb || [];
  }

  /**
   * Get current room info.
   * @returns {object|null}
   */
  function getRoom() {
    return _G?.room || null;
  }

  /**
   * Get current floor info.
   * @returns {object}
   */
  function getFloorInfo() {
    return {
      floor: _G?.floor || 1,
      floorOrder: _G?.floorOrder,
      runMod: _G?.runMod,
      floorPlan: _G?.floorPlan,
      node: _G?.node,
      inSecret: _G?.inSecret,
      secretFrom: _G?.secretFrom,
      secretReturn: _G?.secretReturn,
    };
  }

  /**
   * Get UI state for HUD/map.
   * @returns {object}
   */
  function getUIState() {
    return {
      state: _G?.state,
      stateT: _G?.stateT,
      fade: _G?.fade,
      overlayT: _G?.overlayT,
      mapOpen: _G?.mapOpen,
      mapT: _G?.mapT,
      toast: _G?.toast,
      creditFlash: _G?.creditFlash,
      muteMsg: _G?.muteMsg,
      volMsg: _G?.volMsg,
      volVal: _G?.volVal,
      muted: _G?.muted,
      title: _G?.title,
      bannerT: _G?.bannerT,
      hurtFlash: _G?.hurtFlash,
      hudFlash: _G?.hudFlash,
      shakeT: _G?.shakeT,
    };
  }

  /**
   * Get run statistics.
   * @returns {object}
   */
  function getRunStats() {
    return _G?.runStats || {
      kills: 0, eliteKills: 0, dodges: 0,
      chests: 0, dodgeKills: 0, bossKills: 0
    };
  }

  /**
   * Get door state.
   * @returns {object}
   */
  function getDoorState() {
    return _G?.door || { state: 'closed', openT: 0, bumpMsg: 0 };
  }

  /**
   * Get pickups/chests in room.
   * @returns {object}
   */
  function getRoomItems() {
    return {
      pickups: _G?.pickups || [],
      chests: _G?.chests || [],
    };
  }

  /**
   * Get hazards/environmental effects.
   * @returns {object}
   */
  function getHazards() {
    return {
      fires: _G?.fires || [],
      bombs: _G?.bombs || [],
      booms: _G?.booms || [],
      strikes: _G?.strikes || [],
      air: _G?.air || [],
      gusts: _G?.gusts || [],
      tumble: _G?.tumble,
      tumbleT: _G?.tumbleT,
      hazardT: _G?.hazardT,
    };
  }

  // ---- Backward Compatibility ----

  // Expose G directly for legacy code (core.js will set this)
  Object.defineProperty(window, 'G', {
    get: () => _G,
    set: (v) => { _G = v; },
    configurable: true
  });

  // Export module
  window.State = {
    initState,
    getRaw,
    get,
    set,
    update,
    updateMany,
    subscribe,
    subscribeMany,
    batch,
    createAction,
    reduce,
    dispatch,
    registerValidator,
    validate,
    getHistory,
    clearHistory,
    // Selectors
    getPlayerState,
    getRoomFoes,
    getAllFoes,
    getBoss,
    getActiveEffects,
    getEnemyBullets,
    getPlayerBullets,
    getRoom,
    getFloorInfo,
    getUIState,
    getRunStats,
    getDoorState,
    getRoomItems,
    getHazards,
  };
})();