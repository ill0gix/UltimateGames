/* UltimateGames Shared Account Layer (100% compatible with Orb Wars AGOrbNet profiles) */
(function (global) {
  'use strict';

  const NKEY = 'orbwars_user';
  const DKEY = 'orbwars_disp';
  const UKEY = 'orbwars_uchg';
  const CKEY = 'orbwars_ch';
  const UCD = 18000000;
  const ONLINE_MS = 90000;
  const ADMIN_NAMES = new Set(['ultimategames', 'ultimategames2']);

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nk = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const BAD_RE = /\b(fuck|shit|bitch|cunt|nigg|fagg|retard|slut|whore|porn|cock|dick|pussy|asshole|kys)\b/i;
  function isBad(s) {
    const raw = String(s || '');
    const flat = raw.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
    return BAD_RE.test(raw) || BAD_RE.test(flat);
  }
  function safeName(raw, max) {
    const m = max || 20;
    const name = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, m);
    if (!name) return { err: 'Enter a name first.' };
    if (name.length < 2) return { err: 'Name must be at least 2 characters.' };
    if (isBad(name)) return { err: 'That name is not allowed.' };
    return { name };
  }

  async function sha256(s) {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (_) {
      let h = 5381;
      for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
      return 'x' + h;
    }
  }
  const hashCode = (uid, c) => sha256('ow:' + uid + ':' + c);
  const hashCodeG = c => sha256('owg:' + c);

  function badgeHtml(v, vip, adm) {
    if (v && typeof v === 'object') {
      adm = !!(v.isAdmin || v.adm || ADMIN_NAMES.has(nk(v.user || '')));
      vip = !!v.vip;
      v = !!(v.verified || v.ver);
    }
    const items = [];
    if (adm) items.push('<span class="ug-b-ic" title="Admin"><svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e53935"/><path fill="#fff" d="M10.65 5.4h2.7L17.6 18h-2.55l-.85-2.75H9.8L8.95 18H6.4l4.25-12.6zm-.15 7.65h3L12 8.2l-1.5 4.85z"/></svg></span>');
    if (vip) items.push('<span class="ug-b-ic" title="VIP" style="filter:drop-shadow(0 0 3px rgba(255,212,0,.55))"><svg width="15" height="15" viewBox="0 0 24 24"><polygon points="12,1.2 22.8,12 12,22.8 1.2,12" fill="#f5b800" stroke="#ffe885" stroke-width="1.4"/><polygon points="12,5.4 18.6,12 12,18.6 5.4,12" fill="#fff2a8" opacity=".45"/></svg></span>');
    if (v) items.push('<span class="ug-b-ic" title="Verified"><svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2d95ff"/><path fill="#fff" d="M9.5 16.5 5 12l1.45-1.45L9.5 13.6 17.55 5.55 19 7z"/></svg></span>');
    return items.length ? '<span class="ug-b-wrap">' + items.join('') + '</span>' : '';
  }

  function onlineDotHtml(isOn) {
    return isOn ? '<span class="ug-on-dot" title="Online"></span>' : '';
  }

  function isSafeAvatar(url) {
    return typeof url === 'string' && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(url) && url.length <= 45000;
  }

  function avatarHtml(avatarUrl, name, size, extraClass) {
    const sz = Math.max(16, (+size || 28) | 0);
    const cls = extraClass ? ' ' + esc(extraClass) : '';
    const initL = (String(name || '?').trim()[0] || '?').toUpperCase();
    if (isSafeAvatar(avatarUrl)) {
      return `<img class="ug-av-img${cls}" src="${avatarUrl}" alt="${esc(name || 'Avatar')}" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover;display:inline-block;vertical-align:middle;flex-shrink:0;border:1.5px solid rgba(255,255,255,.22)">`;
    }
    const fs = Math.max(10, Math.round(sz * 0.46));
    return `<span class="ug-av-fb${cls}" style="width:${sz}px;height:${sz}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;background:linear-gradient(135deg,#00e5ff,#8b5cf6);color:#040814;font-weight:900;font-size:${fs}px;line-height:1">${esc(initL)}</span>`;
  }

  const AVATAR_PRESETS = [
    ['🎮', '#00e5ff', '#3b82f6'],
    ['⚡', '#facc15', '#f97316'],
    ['🔥', '#ef4444', '#f59e0b'],
    ['👾', '#a855f7', '#ec4899'],
    ['🐉', '#22c55e', '#06b6d4'],
    ['👑', '#fbbf24', '#d97706'],
    ['💎', '#38e8ff', '#39ff14'],
    ['🦊', '#fb923c', '#dc2626'],
    ['👽', '#4ade80', '#16a34a'],
    ['🤖', '#60a5fa', '#6366f1'],
    ['🚀', '#38bdf8', '#8b5cf6'],
    ['💀', '#94a3b8', '#334155']
  ];

  function makePresetAvatar(emoji, c1, c2) {
    try {
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 128;
      const ctx = cv.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, c1 || '#00e5ff');
      g.addColorStop(1, c2 || '#8b5cf6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '66px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.fillText(emoji || '🎮', 64, 68);
      return cv.toDataURL('image/jpeg', 0.85);
    } catch (_) { return ''; }
  }

  function renderBitmapToAvatar(src, w, h) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b1224';
    ctx.fillRect(0, 0, 128, 128);
    const side = Math.min(w, h) || 1;
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;
    ctx.drawImage(src, sx, sy, side, side, 0, 0, 128, 128);
    let url = cv.toDataURL('image/jpeg', 0.82);
    if (url.length > 22000) url = cv.toDataURL('image/jpeg', 0.65);
    if (url.length > 32000) url = cv.toDataURL('image/jpeg', 0.48);
    return url;
  }

  async function processAvatarFile(file) {
    if (!file) throw new Error('No file selected.');
    if (file.size && file.size > 25 * 1024 * 1024) throw new Error('File is too large (max 25 MB).');

    // Method 1: createImageBitmap (fast + auto-handles mobile EXIF camera rotation)
    if (typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(file);
        try {
          const out = renderBitmapToAvatar(bmp, bmp.width, bmp.height);
          if (isSafeAvatar(out)) return out;
        } finally {
          if (bmp.close) try { bmp.close(); } catch (_) {}
        }
      } catch (_) {}
    }

    // Method 2: Object URL -> <img> (works for SVG, GIF, WebP, BMP, PNG, JPG, mobile photos)
    const loadImg = (srcUrl) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = srcUrl;
    });

    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      const objUrl = URL.createObjectURL(file);
      try {
        const img = await loadImg(objUrl);
        const w = img.naturalWidth || img.width || 128;
        const h = img.naturalHeight || img.height || 128;
        const out = renderBitmapToAvatar(img, w, h);
        if (isSafeAvatar(out)) return out;
      } catch (_) {
      } finally {
        try { URL.revokeObjectURL(objUrl); } catch (_) {}
      }
    }

    // Method 3: FileReader DataURL fallback (older mobile WebViews / strict file managers)
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('Could not read file.'));
      fr.readAsDataURL(file);
    });
    const img = await loadImg(dataUrl);
    const w = img.naturalWidth || img.width || 128;
    const h = img.naturalHeight || img.height || 128;
    const out = renderBitmapToAvatar(img, w, h);
    if (!isSafeAvatar(out)) throw new Error('Unsupported image file.');
    return out;
  }

  let db = null;
  let uid = '';
  let sid = '';
  let initPromise = null;
  let unsub = null;
  let unsubBan = null;
  let unsubDel = null;
  let hbTimer = null;
  const onlineMap = Object.create(null);
  const nameMap = Object.create(null);
  const avatarMap = Object.create(null);
  const profileCacheByUid = new Map();
  const profileCacheByUser = new Map();
  const listeners = new Set();

  function getAvatar(checkUid, checkUser) {
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) {
      if (isSafeAvatar(state.avatar)) return state.avatar;
    }
    if (checkUid && isSafeAvatar(avatarMap[checkUid])) return avatarMap[checkUid];
    const k = checkUser ? nk(checkUser) : '';
    if (k && isSafeAvatar(avatarMap['u:' + k])) return avatarMap['u:' + k];
    return '';
  }

  const state = {
    ready: false,
    uid: '',
    user: '',
    disp: '',
    avatar: '',
    bio: '',
    tagline: '',
    totalPlayMs: 0,
    uchg: 0,
    ch: '',
    gh: '',
    verified: false,
    vip: false,
    vipUntil: 0,
    nameColor: '',
    isAdmin: false,
    banned: false,
    bannedBy: '',
    bannedAt: 0,
    notice: '',
    roleT: 0,
    chatOn: true,
    stats: null,
    alltime: null
  };

  const PAGE_TO_ACTIVITY = {
    '': 'UltimateGames Hub',
    'index.html': 'UltimateGames Hub',
    'orb-wars.html': 'Orb Wars',
    'hotel-50.html': 'Hotel 50',
    'grid-runner.html': 'Grid Runner',
    'beatbash.html': 'BeatBash',
    'chance-lab.html': 'Chance Lab',
    'blockforge.html': 'BlockForge',
    'cubeworld.html': 'CubeWorld',
    'portal-defenders-td.html': 'Portal Defenders TD',
    'shape-siege.html': 'Shape Siege',
    'chat.html': 'UltimateChat',
    'admin.html': 'Admin Panel',
    'studio.html': 'Creator Studio',
    'play-user-game.html': 'Playing User Game'
  };

  function getCurrentActivity() {
    try {
      const base = (window.location.pathname || '').split('/').pop().toLowerCase();
      return PAGE_TO_ACTIVITY[base] || 'UltimateGames';
    } catch (_) { return 'UltimateGames'; }
  }

  const MAX_ACTIVE_STEP_MS = 10000;
  function isPageActive() {
    if (typeof document === 'undefined') return true;
    return document.visibilityState === 'visible' && !document.hidden;
  }

  function getSessionInfo(forUid, opts) {
    const id = forUid || uid || state.uid || 'guest';
    const sk = 'ug_sess_v2__' + id;
    const now = Date.now();
    const curSavedTotal = Math.max(state.totalPlayMs || 0, readLocalTotalPlayMs(id));
    let activeMs = 0;
    let lastTick = 0;
    let baseTotal = -1;
    let loaded = false;
    const readRec = (storage) => {
      try {
        const raw = storage.getItem(sk);
        if (!raw) return null;
        const o = JSON.parse(raw);
        if (o && typeof o.activeMs === 'number' && o.activeMs >= 0) return o;
      } catch (_) {}
      return null;
    };
    const sObj = (typeof sessionStorage !== 'undefined') ? readRec(sessionStorage) : null;
    if (sObj) {
      activeMs = sObj.activeMs;
      lastTick = sObj.lastTick || now;
      if (typeof sObj.baseTotal === 'number' && sObj.baseTotal >= 0) baseTotal = sObj.baseTotal;
      loaded = true;
    } else {
      const lObj = (typeof localStorage !== 'undefined') ? readRec(localStorage) : null;
      // Preserve session across immediate page reloads/navigation (<= 20s gap), never across closed/sleeping device!
      if (lObj && (now - (lObj.lastSeen || lObj.lastTick || 0)) <= 20000) {
        activeMs = lObj.activeMs;
        lastTick = now; // Do NOT add the reload gap itself
        if (typeof lObj.baseTotal === 'number' && lObj.baseTotal >= 0) baseTotal = lObj.baseTotal;
        loaded = true;
      }
    }
    if (!loaded) {
      activeMs = 0;
      lastTick = now;
      baseTotal = curSavedTotal;
    } else if (baseTotal < 0) {
      baseTotal = Math.max(0, curSavedTotal - activeMs);
    }

    const skipAccum = opts && opts.resetTickOnly;
    if (!skipAccum && isPageActive() && lastTick > 0) {
      const dt = now - lastTick;
      // Only count time while page is actually open & visible; discard any sleep/lock/background gap > 10s
      if (dt > 0 && dt <= MAX_ACTIVE_STEP_MS) {
        activeMs += dt;
      }
    }
    lastTick = now;
    const rec = JSON.stringify({ activeMs, lastTick, baseTotal, lastSeen: now });
    try { sessionStorage.setItem(sk, rec); } catch (_) {}
    try { localStorage.setItem(sk, rec); } catch (_) {}
    return { activeMs, baseTotal, start: now - activeMs };
  }

  function getSessionStart(forUid) {
    return getSessionInfo(forUid).start;
  }

  function readLocalTotalPlayMs(forUid) {
    try {
      const v = +localStorage.getItem('ug_totplay_v1__' + (forUid || uid || '')) || 0;
      return v > 0 ? v : 0;
    } catch (_) { return 0; }
  }
  function writeLocalTotalPlayMs(forUid, ms) {
    try { localStorage.setItem('ug_totplay_v1__' + (forUid || uid || ''), String(Math.max(0, Math.round(ms || 0)))); } catch (_) {}
  }

  function freshTime(rec) {
    if (!rec) return 0;
    if (rec.t === 0) return 0;
    return (typeof rec._rxAt === 'number' && rec._rxAt > 0) ? rec._rxAt : (rec.t || 0);
  }

  function getPresence(checkUid, checkUser, profileObj) {
    const now = Date.now();
    const profMs = (profileObj && +profileObj.totalPlayMs) || 0;
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) {
      const si = getSessionInfo(uid);
      const sessMs = Math.max(0, si.activeMs);
      const liveTot = Math.max(si.baseTotal + sessMs, state.totalPlayMs || 0, readLocalTotalPlayMs(uid), profMs, sessMs);
      return {
        online: !state.banned && isPageActive(),
        game: getCurrentActivity(),
        sessionStart: now - sessMs,
        sessionMs: sessMs,
        totalPlayMs: liveTot,
        t: now
      };
    }
    let rec = (checkUid && onlineMap[checkUid]) || null;
    const k = checkUser ? nk(checkUser) : '';
    if ((!rec || now - freshTime(rec) >= ONLINE_MS) && k) {
      for (const v of Object.values(onlineMap)) {
        if (v && v.user && nk(v.user) === k) {
          if (!rec || freshTime(v) > freshTime(rec)) rec = v;
        }
      }
    }
    const isOn = isOnline(checkUid, checkUser) && (!rec || rec.active !== false);
    const refT = freshTime(rec);
    // Cap live interpolation to 20s since last heartbeat so closed/sleeping devices stop ticking immediately
    const liveSinceBeat = (isOn && refT > 0) ? Math.max(0, Math.min(20000, now - refT)) : 0;
    let sessMs = 0;
    if (isOn) {
      if (rec && typeof rec.sessionMs === 'number' && rec.sessionMs >= 0) {
        sessMs = rec.sessionMs + liveSinceBeat;
      } else if (rec && rec.sessionStart > 0) {
        sessMs = Math.max(0, (refT || now) - rec.sessionStart) + liveSinceBeat;
      }
    }
    const sessStart = isOn ? (now - sessMs) : 0;
    const recMs = (rec && +rec.totalPlayMs) || 0;
    const liveTot = Math.max(profMs, recMs + liveSinceBeat, sessMs);
    return {
      online: isOn,
      game: isOn ? ((rec && rec.game) || 'UltimateGames') : '',
      sessionStart: sessStart,
      sessionMs: sessMs,
      totalPlayMs: liveTot,
      t: refT
    };
  }

  function isAdminAccount(p) {
    const x = p || state;
    return !!(x.isAdmin || ADMIN_NAMES.has(nk(x.user || '')));
  }

  function isOnline(checkUid, checkUser) {
    if (state.user && ((checkUid && checkUid === uid) || (checkUser && nk(checkUser) === nk(state.user)))) return true;
    const now = Date.now();
    if (checkUid && onlineMap[checkUid] && now - freshTime(onlineMap[checkUid]) < ONLINE_MS) return true;
    const k = checkUser ? nk(checkUser) : '';
    if (k) {
      if (nameMap[k] && now - freshTime(nameMap[k]) < ONLINE_MS) return true;
      for (const v of Object.values(onlineMap)) {
        if (v && v.user && nk(v.user) === k && now - freshTime(v) < ONLINE_MS) return true;
      }
    }
    return false;
  }

  function dedupeProfiles(list) {
    const byKey = new Map();
    for (const p of (list || [])) {
      if (!p || !p.user) continue;
      const k = nk(p.user);
      if (!k) continue;
      const prev = byKey.get(k);
      if (!prev) {
        byKey.set(k, Object.assign({}, p));
      } else {
        const merged = Object.assign({}, prev);
        const pNewer = (p.t || 0) >= (prev.t || 0);
        if (pNewer) {
          if (p.disp) merged.disp = p.disp;
          if (p.bio) merged.bio = p.bio;
          if (p.tagline) merged.tagline = p.tagline;
          merged.t = p.t || prev.t || 0;
        } else {
          if (!merged.disp && p.disp) merged.disp = p.disp;
          if (!merged.bio && p.bio) merged.bio = p.bio;
          if (!merged.tagline && p.tagline) merged.tagline = p.tagline;
        }
        // Prefer highest roleT (or union of granted badges)
        if ((p.roleT || 0) > (prev.roleT || 0)) {
          merged.verified = !!p.verified;
          merged.vip = !!p.vip;
          merged.isAdmin = !!p.isAdmin;
          merged.roleT = p.roleT;
        } else if ((p.roleT || 0) === (prev.roleT || 0)) {
          merged.verified = !!(prev.verified || p.verified);
          merged.vip = !!(prev.vip || p.vip);
          merged.isAdmin = !!(prev.isAdmin || p.isAdmin);
        }
        // Prefer canonical uid (matching names/<k>, or current uid, or richer stats)
        const nameOwner = nameMap[k] && nameMap[k].uid;
        if (p.uid === uid || (nameOwner && p.uid === nameOwner && prev.uid !== uid)) {
          merged.uid = p.uid;
        }
        if ((p.stats && (p.stats.games || 0)) > (merged.stats && (merged.stats.games || 0) || 0)) {
          merged.stats = p.stats;
        }
        if (!merged.gh && p.gh) merged.gh = p.gh;
        if (!merged.ch && p.ch) merged.ch = p.ch;
        byKey.set(k, merged);
      }
    }
    return [...byKey.values()];
  }

  let _notifyPending = false;
  function notify() {
    if (_notifyPending) return;
    _notifyPending = true;
    setTimeout(() => {
      _notifyPending = false;
      const snap = getState();
      listeners.forEach(fn => { try { fn(snap); } catch (e) { console.error(e); } });
    }, 0);
  }

  function isValidHexColor(c) {
    return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.trim());
  }

  function isVipActive(s) {
    if (!s) return false;
    return !!(s.vip || (Number(s.vipUntil) || 0) > Date.now());
  }

  function getState() {
    const vipOn = isVipActive(state);
    const admOn = !!state.user && !state.banned && isAdminAccount(state);
    const until = Number(state.vipUntil) || 0;
    const daysLeft = until > Date.now() ? Math.ceil((until - Date.now()) / 86400000) : 0;
    const nc = (vipOn || admOn) && isValidHexColor(state.nameColor) ? state.nameColor.trim() : '';
    return Object.assign({}, state, {
      vip: vipOn,
      vipPerm: !!state.vip,
      vipUntil: until,
      vipDaysLeft: daysLeft,
      nameColor: nc,
      signedIn: !!state.user,
      admin: admOn,
      online: !!state.user && !state.banned
    });
  }

  function readKV(k) {
    try {
      const v = global.AGOrbNet && global.AGOrbNet.getKV(k);
      if (v) return v;
    } catch (_) {}
    try { return localStorage.getItem(k) || ''; } catch (_) { return ''; }
  }

  function writeKV(k, v) {
    try { localStorage.setItem(k, String(v)); } catch (_) {}
    try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, String(v)); } catch (_) {}
  }

  function applyProfileData(x) {
    if (!x) return;
    if (x.user) state.user = x.user;
    state.disp = x.disp || state.disp || state.user;
    if (x.avatar !== undefined) state.avatar = isSafeAvatar(x.avatar) ? x.avatar : '';
    state.bio = x.bio != null ? x.bio : state.bio;
    state.tagline = x.tagline != null ? x.tagline : state.tagline;
    state.totalPlayMs = Math.max(state.totalPlayMs || 0, +x.totalPlayMs || 0, readLocalTotalPlayMs(uid));
    state.uchg = Math.max(state.uchg || 0, +x.uchg || 0);
    if (x.ch) state.ch = x.ch;
    if (x.gh) state.gh = x.gh;
    if (x.vipUntil !== undefined) state.vipUntil = Math.max(Number(state.vipUntil) || 0, Number(x.vipUntil) || 0);
    if (x.nameColor !== undefined) state.nameColor = isValidHexColor(x.nameColor) ? x.nameColor.trim() : '';
    const rt = x.roleT || 0;
    if (rt >= (state.roleT || 0)) {
      state.verified = !!x.verified;
      state.vip = !!x.vip;
      state.isAdmin = !!x.isAdmin;
      state.roleT = rt;
    }
    if (x.banned !== undefined) {
      state.banned = !!x.banned;
      state.bannedBy = x.banned ? (x.bannedBy || state.bannedBy || '') : '';
      state.bannedAt = x.banned ? (x.bannedAt || state.bannedAt || 0) : 0;
    }
    if (x.chatOn !== undefined) state.chatOn = x.chatOn !== false;
    if (x.stats) state.stats = x.stats;
    if (x.alltime) state.alltime = x.alltime;
  }

  async function isUidBanned(checkUid, pd) {
    if (db && checkUid) {
      try {
        const bs = await db.doc('bans/' + checkUid).get();
        if (bs && bs.exists) {
          const bd = bs.data() || {};
          return bd.active !== false;
        }
      } catch (_) {}
    }
    return !!(pd && pd.banned);
  }

  function forgetDeviceAccount(targetUid, targetUser) {
    try {
      const k = targetUser ? nk(targetUser) : '';
      const list = listDeviceAccounts().filter(a => a && a.uid !== targetUid && (!k || nk(a.user) !== k));
      localStorage.setItem(DEV_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  async function handleAccountDeleted(delUid, delUser) {
    forgetDeviceAccount(delUid || uid, delUser || state.user);
    await signOut({
      skipRemember: true,
      skipPresenceClear: true,
      notice: 'Your account was deleted by an Admin. Create a new account to keep playing!'
    });
  }

  let lastPlayTickAt = Date.now();
  let lastProfPlaySyncAt = 0;
  let activeTickTimer = null;

  function flushPlaytime(forceProfSync, opts) {
    if (!uid || !state.user || state.banned) return;
    const now = Date.now();
    const si = getSessionInfo(uid, opts);
    const sessMs = Math.max(0, si.activeMs);
    const computed = Math.max(si.baseTotal + sessMs, state.totalPlayMs || 0, readLocalTotalPlayMs(uid), sessMs);
    lastPlayTickAt = now;
    state.totalPlayMs = computed;
    writeLocalTotalPlayMs(uid, state.totalPlayMs);
    if (db && (forceProfSync || now - lastProfPlaySyncAt >= 30000)) {
      lastProfPlaySyncAt = now;
      db.doc('profiles/' + uid).update({ totalPlayMs: state.totalPlayMs, t: now }).catch(() => {});
    }
  }

  let lastNameBeatKey = '';
  function beatPresence(forceInactive) {
    if (!db || !uid || !state.user || state.banned) return;
    const active = forceInactive ? false : isPageActive();
    flushPlaytime(false, active ? null : { resetTickOnly: true });
    const now = Date.now();
    const k = nk(state.user);
    const game = getCurrentActivity();
    const si = getSessionInfo(uid, { resetTickOnly: true });
    const sessionMs = Math.max(0, si.activeMs);
    const sessionStart = now - sessionMs;
    const rec = { uid, user: state.user, game, active, sessionStart, sessionMs, totalPlayMs: state.totalPlayMs || 0, t: active ? now : 0, _rxAt: active ? now : 0 };
    onlineMap[uid] = rec;
    nameMap[k] = { uid, name: state.user, t: now };
    db.doc('online/' + uid).set(rec).catch(() => {});
    const nameKey = k + '|' + uid + '|' + state.user;
    if (lastNameBeatKey !== nameKey) {
      lastNameBeatKey = nameKey;
      db.doc('names/' + k).set({ uid, sid, name: state.user, t: now }).catch(() => {});
    }
  }

  let hbWired = false;
  function startPresenceHB() {
    lastPlayTickAt = Date.now();
    if (isPageActive()) beatPresence();
    if (!hbWired) {
      hbWired = true;
      if (global.AGOrbNet && global.AGOrbNet.onHubConnect) {
        global.AGOrbNet.onHubConnect(() => {
          if (state.user && !state.banned && isPageActive()) beatPresence();
        });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!state.user || state.banned) return;
          if (document.hidden) {
            flushPlaytime(true);
            beatPresence(true);
          } else {
            // Returning from hidden/sleep: reset lastTick WITHOUT adding the hidden gap!
            getSessionInfo(uid, { resetTickOnly: true });
            lastPlayTickAt = Date.now();
            beatPresence(false);
          }
        });
      }
      if (typeof window !== 'undefined') {
        const onLeave = () => {
          if (state.user && !state.banned) {
            flushPlaytime(true);
            beatPresence(true);
          }
        };
        window.addEventListener('pagehide', onLeave);
        window.addEventListener('beforeunload', onLeave);
      }
    }
    if (!activeTickTimer) {
      activeTickTimer = setInterval(() => {
        if (state.user && !state.banned && isPageActive()) {
          getSessionInfo(uid);
        }
      }, 5000);
    }
    if (hbTimer) return;
    hbTimer = setInterval(() => {
      if (state.user && !state.banned && isPageActive()) beatPresence();
    }, 25000);
  }

  function watchProfile() {
    if (!db || !uid) return;
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    if (unsubBan) { try { unsubBan(); } catch (_) {} unsubBan = null; }
    if (unsubDel) { try { unsubDel(); } catch (_) {} unsubDel = null; }
    const watchedUid = uid;
    unsub = db.doc('profiles/' + watchedUid).onSnapshot(s => {
      if (!s.exists) return;
      applyProfileData(s.data());
      notify();
    }, () => {});
    unsubBan = db.doc('bans/' + watchedUid).onSnapshot(s => {
      if (watchedUid !== uid) return;
      const d = s.exists ? (s.data() || {}) : null;
      const isB = !!(d && d.active !== false);
      if (isB) {
        state.banned = true;
        state.bannedBy = d.by || state.bannedBy || '';
        state.bannedAt = d.t || state.bannedAt || 0;
        notify();
      } else if (state.banned) {
        state.banned = false;
        state.bannedBy = '';
        state.bannedAt = 0;
        notify();
      }
    }, () => {});
    unsubDel = db.doc('deleted/' + watchedUid).onSnapshot(s => {
      if (watchedUid !== uid || !state.user) return;
      if (s.exists) {
        const d = s.data() || {};
        const delT = d.t || 0;
        if (!state.uchg || delT >= state.uchg - 1000) {
          handleAccountDeleted(watchedUid, state.user);
        }
      }
    }, () => {});
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      if (!global.AGOrbNet) { state.ready = true; notify(); return getState(); }
      const r = await global.AGOrbNet.init();
      db = r.db;
      uid = r.uid;
      sid = r.uid + '_' + r.tabId;
      state.uid = uid;

      // Watch live presence collections
      try {
        db.collection('online').onSnapshot(snap => {
          snap.docs.forEach(d => { const v = d.data(); if (v && d.id) onlineMap[d.id] = v; });
          notify();
        }, () => {});
        db.collection('names').onSnapshot(snap => {
          snap.docs.forEach(d => { const v = d.data(); if (v && d.id) nameMap[d.id] = v; });
          notify();
        }, () => {});
        db.collection('profiles').onSnapshot(snap => {
          snap.docs.forEach(d => {
            const v = d.data();
            if (!v || !d.id) return;
            profileCacheByUid.set(d.id, v);
            if (v.user) profileCacheByUser.set(nk(v.user), v);
            const av = isSafeAvatar(v.avatar) ? v.avatar : '';
            avatarMap[d.id] = av;
            if (v.user) avatarMap['u:' + nk(v.user)] = av;
          });
          notify();
        }, () => {});
      } catch (_) {}

      let u = readKV(NKEY);
      let d = readKV(DKEY);
      let c = +readKV(UKEY) || 0;
      let h = readKV(CKEY);
      let wasDeleted = false;

      try {
        let s = await db.doc('profiles/' + uid).get();
        if (!s.exists && u) {
          const ns = await db.doc('names/' + nk(u)).get();
          if (ns.exists && ns.data().uid) {
            const foundUid = ns.data().uid;
            const ps2 = await db.doc('profiles/' + foundUid).get();
            if (ps2.exists) {
              uid = foundUid;
              state.uid = uid;
              global.AGOrbNet.setUid(uid);
              sid = uid + '_' + global.AGOrbNet.getTabId();
              s = ps2;
            }
          }
        }
        // Check if this account was deleted by an Admin
        const ds = await db.doc('deleted/' + uid).get();
        if (ds.exists && u) {
          const delT = (ds.data() && ds.data().t) || 0;
          const profT = s.exists ? ((s.data() && s.data().t) || 0) : 0;
          if (!s.exists || delT >= Math.max(c, profT) - 1000) {
            wasDeleted = true;
          }
        }
        if (wasDeleted) {
          forgetDeviceAccount(uid, u);
          const newUid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          uid = newUid;
          state.uid = newUid;
          global.AGOrbNet.setUid(newUid);
          sid = newUid + '_' + global.AGOrbNet.getTabId();
          [NKEY, DKEY, UKEY, CKEY].forEach(k => {
            try { localStorage.removeItem(k); } catch (_) {}
            try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, ''); } catch (_) {}
          });
          u = ''; d = ''; c = 0; h = '';
          state.notice = 'Your account was deleted by an Admin. Create a new account to keep playing!';
        } else if (s.exists) {
          applyProfileData(s.data());
          u = state.user || u;
          d = state.disp || d || u;
          c = Math.max(c, state.uchg || 0);
          h = state.ch || h;
        }
        if (!wasDeleted && u) {
          const bs = await db.doc('bans/' + uid).get();
          if (bs.exists) {
            const bd = bs.data() || {};
            if (bd.active !== false) {
              state.banned = true;
              state.bannedBy = bd.by || state.bannedBy || '';
              state.bannedAt = bd.t || state.bannedAt || 0;
            } else {
              state.banned = false;
              state.bannedBy = '';
              state.bannedAt = 0;
            }
          }
        }
      } catch (_) {}

      state.user = u;
      state.disp = d || u;
      state.uchg = c;
      state.ch = h;
      if (u) {
        writeKV(NKEY, u);
        writeKV(DKEY, state.disp);
        writeKV(UKEY, String(state.uchg));
        if (state.ch) writeKV(CKEY, state.ch);
        rememberDeviceAccount();
        if (!state.banned) startPresenceHB();
      }
      watchProfile();
      state.ready = true;
      notify();
      return getState();
    })();
    return initPromise;
  }

  async function saveProfile(extra) {
    await init();
    if (!db || !uid || !state.user) return;
    if (extra) Object.assign(state, extra);
    writeKV(NKEY, state.user);
    writeKV(DKEY, state.disp || state.user);
    writeKV(UKEY, String(state.uchg || 0));
    if (state.ch) writeKV(CKEY, state.ch);

    let existing = {};
    try {
      const cur = await db.doc('profiles/' + uid).get();
      if (cur.exists) {
        existing = cur.data() || {};
        if ((existing.roleT || 0) > (state.roleT || 0)) {
          state.verified = !!existing.verified;
          state.vip = !!existing.vip;
          state.isAdmin = !!existing.isAdmin;
          state.roleT = existing.roleT || 0;
        }
      }
    } catch (_) {}

    const docData = Object.assign({}, existing, {
      uid,
      user: state.user,
      disp: state.disp || state.user,
      avatar: isSafeAvatar(state.avatar) ? state.avatar : '',
      uchg: state.uchg || 0,
      ch: state.ch || '',
      gh: state.gh || '',
      bio: state.bio || '',
      tagline: state.tagline || '',
      totalPlayMs: Math.max(+existing.totalPlayMs || 0, state.totalPlayMs || 0, readLocalTotalPlayMs(uid)),
      verified: !!state.verified,
      vip: !!state.vip,
      vipUntil: Math.max(+existing.vipUntil || 0, Number(state.vipUntil) || 0),
      nameColor: isValidHexColor(state.nameColor) ? state.nameColor.trim() : '',
      isAdmin: !!state.isAdmin,
      roleT: state.roleT || 0,
      chatOn: state.chatOn !== false,
      t: Date.now()
    });
    await db.doc('profiles/' + uid).set(docData);
    notify();
  }

  async function findExistingByKey(key) {
    const matches = [];
    let primaryUid = '';
    try {
      const pre = await db.doc('names/' + key).get();
      if (pre.exists && pre.data().uid) primaryUid = pre.data().uid;
    } catch (_) {}
    try {
      const all = await db.collection('profiles').get();
      for (const doc of all.docs) {
        const pd = doc.data();
        if (pd && pd.user && nk(pd.user) === key) {
          matches.push(Object.assign({ uid: doc.id }, pd));
        }
      }
    } catch (_) {}
    if (!matches.length && primaryUid) {
      try {
        const ps = await db.doc('profiles/' + primaryUid).get();
        if (ps.exists) matches.push(Object.assign({ uid: primaryUid }, ps.data()));
      } catch (_) {}
    }
    if (!matches.length) return null;
    // Choose canonical doc (prefer primaryUid, or highest roleT, or latest t)
    matches.sort((a, b) => {
      if (a.uid === primaryUid) return -1;
      if (b.uid === primaryUid) return 1;
      return ((b.roleT || 0) - (a.roleT || 0)) || ((b.t || 0) - (a.t || 0));
    });
    return { primary: matches[0], duplicates: matches.slice(1) };
  }

  function encodeVaultCode(u, code) {
    const s = String(code || '').trim();
    if (!s) return '';
    const salt = 'ugv1:' + String(u || '');
    let out = '';
    for (let i = 0; i < s.length; i++) {
      out += String.fromCharCode(s.charCodeAt(i) ^ (salt.charCodeAt(i % salt.length) & 0x7f) ^ ((i * 31 + 17) & 0x7f));
    }
    try { return btoa(out); } catch (_) { return ''; }
  }
  function decodeVaultCode(u, enc) {
    if (!enc) return '';
    try {
      const raw = atob(String(enc));
      const salt = 'ugv1:' + String(u || '');
      let out = '';
      for (let i = 0; i < raw.length; i++) {
        out += String.fromCharCode(raw.charCodeAt(i) ^ (salt.charCodeAt(i % salt.length) & 0x7f) ^ ((i * 31 + 17) & 0x7f));
      }
      return out;
    } catch (_) { return ''; }
  }
  async function storeVaultCode(u, code) {
    if (!db || !u || !/^[0-9]{1,8}$/.test(String(code || '').trim())) return;
    const enc = encodeVaultCode(u, code);
    if (!enc) return;
    try { await db.doc('vault_codes/' + u).set({ uid: u, enc, t: Date.now() }); } catch (_) {}
  }
  // Fast synchronous SHA-256 for resolving short numeric account codes directly from online profile hashes
  const _S256_K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  const _S256_W = new Uint32Array(64);
  function sha256AsciiHex(str) {
    const len = str.length;
    const bitLen = len * 8;
    const blocks = ((len + 9 + 63) >> 6);
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const W = _S256_W, K = _S256_K;
    for (let b = 0; b < blocks; b++) {
      const base = b << 6;
      for (let i = 0; i < 16; i++) {
        const o = base + (i << 2);
        let w = 0;
        for (let j = 0; j < 4; j++) {
          const idx = o + j;
          let byte = 0;
          if (idx < len) byte = str.charCodeAt(idx) & 0xff;
          else if (idx === len) byte = 0x80;
          else if (b === blocks - 1 && i >= 14) {
            byte = i === 15 ? ((bitLen >>> ((3 - j) * 8)) & 0xff) : 0;
          }
          w = (w << 8) | byte;
        }
        W[i] = w >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const x = W[i - 15], y = W[i - 2];
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let a = h0, bb = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & bb) ^ (a & c) ^ (bb & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + bb) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(v => v.toString(16).padStart(8, '0')).join('');
  }

  async function resolveCodeFromOnlineHashes(targetUid, gh, ch) {
    if (!gh && !ch) return '';
    const useGh = !!gh;
    const prefix = useGh ? 'owg:' : ('ow:' + targetUid + ':');
    const target = useGh ? gh : ch;
    const check = (c) => sha256AsciiHex(prefix + c) === target;

    // 1. Common 6-8 digit codes first (instant)
    const common = [
      '123456', '654321', '000000', '111111', '222222', '333333', '444444', '555555',
      '666666', '777777', '888888', '999999', '123123', '112233', '102030', '696969',
      '1234567', '7654321', '0000000', '1111111', '12345678', '87654321', '00000000',
      '11111111', '22222222', '99999999', '12341234', '20242024', '20252025', '20262026'
    ];
    for (const c of common) { if (check(c)) return c; }

    // 2. All 1-4 digit codes (unpadded + zero-padded 2/3/4 digits)
    for (let i = 0; i <= 9999; i++) {
      const s = String(i);
      if (check(s)) return s;
      if (i < 10) {
        if (check('0' + s)) return '0' + s;
        if (check('00' + s)) return '00' + s;
        if (check('000' + s)) return '000' + s;
      } else if (i < 100) {
        if (check('0' + s)) return '0' + s;
        if (check('00' + s)) return '00' + s;
      } else if (i < 1000) {
        if (check('0' + s)) return '0' + s;
      }
      if ((i & 2047) === 2047) await new Promise(r => setTimeout(r, 0));
    }

    // 3. All 5-digit codes (00000..99999)
    for (let i = 0; i <= 99999; i++) {
      const s = String(i).padStart(5, '0');
      if (check(s)) return s;
      if ((i & 4095) === 4095) await new Promise(r => setTimeout(r, 0));
    }
    return '';
  }

  async function adminGetVaultCode(targetUid) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    if (!targetUid) return { err: 'Invalid account.' };
    try {
      // 1. Check vault_codes/ first (instant)
      const snap = await db.doc('vault_codes/' + targetUid).get();
      if (snap.exists) {
        const d = snap.data() || {};
        const dec = decodeVaultCode(targetUid, d.enc);
        if (dec) return { ok: true, code: dec };
      }
      // 2. Otherwise read the online account's stored hash from profiles/ and resolve directly
      const ps = await db.doc('profiles/' + targetUid).get();
      if (ps.exists) {
        const pd = ps.data() || {};
        if (pd.gh || pd.ch) {
          const found = await resolveCodeFromOnlineHashes(targetUid, pd.gh || '', pd.ch || '');
          if (found) {
            storeVaultCode(targetUid, found);
            return { ok: true, code: found, resolved: true };
          }
          return { ok: true, code: '', hashedOnly: true };
        }
      }
      return { ok: true, code: '' };
    } catch (_) {
      return { err: 'Could not read vault code.' };
    }
  }

  async function signInOrCreate(rawName, rawCode) {
    try {
      await Promise.race([
        init(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('init-timeout')), 4000))
      ]);
    } catch (_) {
      if (!db && global.AGOrbNet && global.AGOrbNet.db) {
        db = global.AGOrbNet.db;
        uid = global.AGOrbNet.getUid();
        sid = uid + '_' + global.AGOrbNet.getTabId();
        state.uid = uid;
        state.ready = true;
      }
    }
    if (!db) return 'Storage is still loading. Please tap Sign In again.';
    state.notice = '';
    const sn = safeName(rawName, 20);
    if (sn.err) return sn.err;
    const name = sn.name;
    const key = nk(name);
    if (key.length < 2) return 'Pick a username with at least 2 letters or numbers.';
    const code = String(rawCode || '').trim();
    const chg = !!state.user && nk(state.user) !== key;
    if (state.user && state.banned) return 'This account has been banned by an Admin.';

    // 1. Check if an account with this username already exists (from names/ OR profiles/)
    const found = await findExistingByKey(key);
    if (found && (!state.user || found.primary.uid !== uid)) {
      const pd = found.primary;
      if (!/^[0-9]{1,8}$/.test(code)) return 'That username already exists. Enter its 1–8 digit secret code to sign in.';
      const ghTry = await hashCodeG(code);
      const chTry = await hashCode(pd.uid, code);
      const codeOk = (pd.gh && pd.gh === ghTry) || (pd.ch && pd.ch === chTry);
      if (!codeOk) return 'Wrong secret code for that account.';
      if (await isUidBanned(pd.uid, pd)) return 'This account has been banned by an Admin.';

      // Multi-device sign-in: adopt the EXACT SAME canonical uid (no duplicate account!)
      uid = pd.uid;
      state.uid = uid;
      global.AGOrbNet.setUid(uid);
      sid = uid + '_' + global.AGOrbNet.getTabId();
      state.user = pd.user || name;
      state.disp = pd.disp || state.user;
      state.bio = pd.bio || '';
      state.tagline = pd.tagline || '';
      state.uchg = +pd.uchg || 0;
      state.ch = pd.ch || chTry;
      state.gh = pd.gh || ghTry;
      state.verified = !!pd.verified;
      state.vip = !!pd.vip;
      state.isAdmin = !!pd.isAdmin;
      state.banned = false;
      state.bannedBy = '';
      state.bannedAt = 0;
      state.roleT = pd.roleT || 0;
      state.chatOn = pd.chatOn !== false;
      state.stats = pd.stats || null;
      state.alltime = pd.alltime || null;

      // Merge & clean up any legacy duplicate profiles for this username
      for (const dup of found.duplicates) {
        if ((dup.roleT || 0) > state.roleT) {
          state.verified = !!dup.verified; state.vip = !!dup.vip; state.isAdmin = !!dup.isAdmin; state.roleT = dup.roleT;
        }
        if (!state.bio && dup.bio) state.bio = dup.bio;
        if (dup.uid && dup.uid !== uid) {
          try { await db.doc('profiles/' + dup.uid).delete(); } catch (_) {}
        }
      }

      await db.doc('names/' + key).set({ uid, sid, name: state.user, t: Date.now() });
      await db.doc('codes/' + state.gh).set({ uid, t: Date.now() });
      await storeVaultCode(uid, code);
      await saveProfile();
      rememberDeviceAccount();
      startPresenceHB();
      try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
      watchProfile();
      return '';
    }

    // 2. Create brand-new account (deterministic canonical UID so two devices never create duplicates!) OR rename current account
    if (!state.user) {
      const canonUid = 'acc_' + key;
      uid = canonUid;
      state.uid = uid;
      global.AGOrbNet.setUid(uid);
      sid = uid + '_' + global.AGOrbNet.getTabId();
      try { await db.doc('deleted/' + uid).delete(); } catch (_) {}
    }

    let ph = '';
    if (chg || !state.user || !state.ch) {
      if (!/^[0-9]{1,8}$/.test(code)) return 'Secret code must be 1 to 8 digits.';
      ph = await hashCode(uid, code);
      if (state.user && state.ch && ph !== state.ch) return 'Wrong secret code.';
      if (!state.user || !state.ch) {
        const gh = await hashCodeG(code);
        try {
          const cref = db.doc('codes/' + gh);
          const cs = await cref.get();
          if (cs.exists && cs.data().uid !== uid) return 'That secret code is already used by another account. Pick a different code.';
          await cref.set({ uid, t: Date.now() });
          state.gh = gh;
        } catch (_) {
          return 'Could not reach the sync layer. Try again.';
        }
      }
    }

    if (chg && !isAdminAccount(state)) {
      const left = Math.max(0, (state.uchg || 0) + UCD - Date.now());
      if (left > 0) {
        const mins = Math.ceil(left / 60000);
        const hrs = Math.floor(mins / 60), rem = mins % 60;
        return 'You can change your username again in ' + (hrs ? hrs + 'h ' + rem + 'm' : rem + 'm') + '.';
      }
    }

    const oldUser = state.user;
    if (chg && isAdminAccount(state)) state.isAdmin = true;
    if (!oldUser || chg) state.uchg = Date.now();
    if (ph && !state.ch) state.ch = ph;
    state.user = name;
    state.banned = false;
    state.bannedBy = '';
    state.bannedAt = 0;
    if (!state.disp || state.disp === oldUser) state.disp = name;

    await db.doc('names/' + key).set({ uid, sid, name, t: Date.now() });
    if (/^[0-9]{1,8}$/.test(code)) await storeVaultCode(uid, code);
    await saveProfile();
    rememberDeviceAccount();
    startPresenceHB();
    try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
    if (chg && oldUser) {
      try { await db.doc('names/' + nk(oldUser)).delete(); } catch (_) {}
    }
    watchProfile();
    if (global.AGOrbNet && global.AGOrbNet.requestSync) global.AGOrbNet.requestSync();
    return '';
  }

  const DEV_KEY = 'ug_device_accounts_v1';
  function listDeviceAccounts() {
    try {
      const arr = JSON.parse(localStorage.getItem(DEV_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function rememberDeviceAccount() {
    if (!state.user || !uid) return;
    try {
      const list = listDeviceAccounts().filter(a => a && a.uid !== uid && nk(a.user) !== nk(state.user));
      list.unshift({
        uid,
        user: state.user,
        disp: state.disp || state.user,
        avatar: isSafeAvatar(state.avatar) ? state.avatar : '',
        verified: !!state.verified,
        vip: !!state.vip,
        admin: isAdminAccount(state),
        t: Date.now()
      });
      localStorage.setItem(DEV_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (_) {}
  }

  function scopedKey(baseKey, forUid) {
    let id = forUid || uid || state.uid || '';
    if (!id) {
      try { id = (global.AGOrbNet && global.AGOrbNet.getUid && global.AGOrbNet.getUid()) || localStorage.getItem('ag_orb_uid_v1') || ''; } catch (_) {}
    }
    if (!id) return baseKey;
    const sk = baseKey + '__' + id;
    try {
      if (localStorage.getItem(sk) === null) {
        const legacy = localStorage.getItem(baseKey);
        const ownerKey = baseKey + '__owner';
        const owner = localStorage.getItem(ownerKey);
        if (legacy !== null && (!owner || owner === id)) {
          localStorage.setItem(ownerKey, id);
          localStorage.setItem(sk, legacy);
        }
      }
    } catch (_) {}
    return sk;
  }

  async function updateProfileFields({ disp, bio, tagline, chatOn, avatar, nameColor }) {
    await init();
    if (!state.user) return 'Sign in first.';
    if (state.banned) return 'This account has been banned by an Admin.';
    if (disp !== undefined) {
      const sn = safeName(disp, 20);
      if (sn.err) return sn.err;
      state.disp = sn.name;
    }
    if (avatar !== undefined) {
      if (avatar === '' || avatar === null) state.avatar = '';
      else if (isSafeAvatar(avatar)) state.avatar = avatar;
      else return 'Invalid profile picture format.';
    }
    if (nameColor !== undefined) {
      if (nameColor === '' || nameColor === null) {
        state.nameColor = '';
      } else {
        if (!isVipActive(state) && !isAdminAccount(state)) {
          return 'Custom Account Name Color requires VIP or Admin.';
        }
        const c = String(nameColor).trim();
        if (!isValidHexColor(c)) return 'Pick a valid color.';
        state.nameColor = c;
      }
    }
    if (bio !== undefined) {
      const b = String(bio || '').trim();
      if (b.length > 400) return 'Keep your bio under 400 characters.';
      if (b && isBad(b)) return 'That bio is not allowed.';
      state.bio = b;
    }
    if (tagline !== undefined) {
      const tg = String(tagline || '').trim().slice(0, 60);
      if (tg && isBad(tg)) return 'That status is not allowed.';
      state.tagline = tg;
    }
    if (chatOn !== undefined) state.chatOn = !!chatOn;
    await saveProfile();
    rememberDeviceAccount();
    return '';
  }

  async function verifyAccountCode(rawCode) {
    await init();
    const code = String(rawCode || '').trim();
    if (!/^[0-9]{1,8}$/.test(code) || !state.user || !uid) return false;
    let ch = state.ch || '';
    let gh = state.gh || '';
    if ((!ch || !gh) && db) {
      try {
        const snap = await db.doc('profiles/' + uid).get();
        if (snap && snap.exists) {
          const pd = snap.data() || {};
          if (!ch && pd.ch) ch = pd.ch;
          if (!gh && pd.gh) gh = pd.gh;
        }
      } catch (_) {}
    }
    if (!ch && !gh) return false;
    const chTry = ch ? await hashCode(uid, code) : '';
    const ghTry = gh ? await hashCodeG(code) : '';
    return !!((ch && ch === chTry) || (gh && gh === ghTry));
  }

  async function signOut(opts) {
    opts = opts || {};
    await init();
    if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
    if (unsubBan) { try { unsubBan(); } catch (_) {} unsubBan = null; }
    if (unsubDel) { try { unsubDel(); } catch (_) {} unsubDel = null; }
    if (state.user && !opts.skipRemember) rememberDeviceAccount();
    if (db && state.user && !opts.skipPresenceClear) {
      try { await db.doc('online/' + uid).set({ uid, user: state.user, t: 0 }); } catch (_) {}
      try { await db.doc('names/' + nk(state.user)).set({ uid, sid: '', name: state.user, t: 0 }); } catch (_) {}
      delete onlineMap[uid];
      delete nameMap[nk(state.user)];
    }
    const newUid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    uid = newUid;
    if (global.AGOrbNet) {
      global.AGOrbNet.setUid(newUid);
      sid = newUid + '_' + global.AGOrbNet.getTabId();
    }
    [NKEY, DKEY, UKEY, CKEY].forEach(k => {
      try { localStorage.removeItem(k); } catch (_) {}
      try { if (global.AGOrbNet) global.AGOrbNet.setKV(k, ''); } catch (_) {}
    });
    try { sessionStorage.removeItem('ow_resume_v1'); } catch (_) {}
    Object.assign(state, {
      uid: newUid, user: '', disp: '', avatar: '', bio: '', tagline: '',
      uchg: 0, ch: '', gh: '', verified: false, vip: false, isAdmin: false,
      banned: false, bannedBy: '', bannedAt: 0, notice: opts.notice || '',
      roleT: 0, chatOn: true, stats: null, alltime: null
    });
    notify();
  }

  function clearNotice() {
    if (state.notice) {
      state.notice = '';
      notify();
    }
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // ---- Live-only Global Announcements across all of UltimateGames ----
  const PAGE_JOIN_TIME = Date.now();
  const GM_KEY = 'ug_gmseen_v1';
  let ugGmSeen = 0;
  try { ugGmSeen = Math.max(+localStorage.getItem(GM_KEY) || 0, +localStorage.getItem('orbwars_gmseen') || 0); } catch (_) {}
  let ugGmUn = null;
  let ugGmInit = false;
  let ugGmTimer = null;

  function ensureGlobalBanner() {
    if (document.getElementById('ug-gmsg')) return document.getElementById('ug-gmsg');
    if (!document.getElementById('ug-gmsg-css')) {
      const st = document.createElement('style');
      st.id = 'ug-gmsg-css';
      st.textContent = `
        @keyframes ugGmIn {
          0% { opacity: 0; transform: translate(-50%, -18px) scale(0.96); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        #ug-gmsg{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 16px);left:50%;
          transform:translateX(-50%);z-index:2147483646;
          max-width:min(580px,92vw);min-width:min(280px,84vw);
          padding:12px 20px 14px;border-radius:18px;
          background:linear-gradient(135deg, rgba(8,14,30,.96), rgba(14,22,46,.95));
          border:1.5px solid rgba(56,189,248,.75);
          backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
          font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          text-align:center;
          box-shadow:0 12px 42px rgba(0,0,0,.65), 0 0 28px rgba(56,189,248,.32), inset 0 1px 0 rgba(255,255,255,.14);
          display:none;pointer-events:none;word-break:break-word;
          transition:opacity .45s ease, transform .45s ease;
        }
        #ug-gmsg.show{display:block;opacity:1;animation:ugGmIn .36s cubic-bezier(.22,1,.36,1) both}
        #ug-gmsg.fade{opacity:0;transform:translate(-50%,-10px) scale(.98)}
        #ug-gmsg .ug-gm-tag{
          font-size:10px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;
          color:#7dd3fc;opacity:.85;margin-bottom:5px;
        }
        #ug-gmsg .ug-gm-line{font-size:15.5px;line-height:1.42}
        #ug-gmsg .ug-gm-who{
          color:#38bdf8;font-weight:800;
          text-shadow:0 0 12px rgba(56,189,248,.48);
          margin-right:6px;
        }
        #ug-gmsg .ug-gm-txt{color:#ffffff;font-weight:600}
        #ug-gmsg .ug-b-wrap{display:inline-flex;align-items:center;gap:3px;vertical-align:middle;margin-right:5px}
        #ug-gmsg .ug-b-ic{display:inline-flex;width:16px;height:16px}
        #ug-gmsg .ug-b-ic svg{width:100%;height:100%;display:block}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    const el = document.createElement('div');
    el.id = 'ug-gmsg';
    el.setAttribute('role', 'status');
    (document.body || document.documentElement).appendChild(el);
    return el;
  }

  function playWorldBroadcastSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;

      // Synthetic stereo hall/world impulse response (2.4s smooth decay)
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 2.4);
      const ir = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const decay = Math.pow(1 - i / len, 2.8);
          data[i] = (Math.random() * 2 - 1) * decay;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1400, now);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.24, now);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.42, now);

      lpf.connect(dryGain);
      lpf.connect(conv);
      conv.connect(wetGain);
      dryGain.connect(ctx.destination);
      wetGain.connect(ctx.destination);

      const tone = (freq, start, dur, amp, type) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(amp, start + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        osc.connect(g);
        g.connect(lpf);
        osc.start(start);
        osc.stop(start + dur + 0.05);
      };

      // Deep resonant two-note world-wide chime (D3/D4 -> G3/G4)
      tone(146.83, now, 1.05, 0.34, 'sine');
      tone(293.66, now, 0.95, 0.42, 'triangle');
      tone(440.00, now + 0.02, 0.75, 0.14, 'sine');

      tone(196.00, now + 0.24, 1.35, 0.36, 'sine');
      tone(392.00, now + 0.24, 1.25, 0.45, 'triangle');
      tone(587.33, now + 0.26, 1.00, 0.15, 'sine');

      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 3800);
    } catch (_) {}
  }

  function showGlobalBanner(d) {
    if (!d || !d.text) return;
    const el = ensureGlobalBanner();
    el.classList.remove('fade', 'show');
    el.innerHTML =
      '<div class="ug-gm-tag">Global Announcement</div>' +
      '<div class="ug-gm-line">' +
        '<span class="ug-gm-who">' + badgeHtml(d.ver, d.vip, d.adm) + avatarHtml(getAvatar(d.uid || '', d.by || ''), d.by || 'Admin', 20) + ' ' + esc(d.by || 'Admin') + ':</span>' +
        '<span class="ug-gm-txt">' + esc(d.text) + '</span>' +
      '</div>';
    void el.offsetWidth;
    el.classList.add('show');
    playWorldBroadcastSound();
    clearTimeout(ugGmTimer);
    ugGmTimer = setTimeout(() => {
      el.classList.add('fade');
      setTimeout(() => { el.classList.remove('show', 'fade'); }, 460);
    }, 6500);
  }

  function watchGlobalAnnounce() {
    // Orb Wars renders its own #gmsg banner; avoid double-rendering there
    if (!db || ugGmUn || document.getElementById('gmsg')) return;
    ugGmInit = false;
    ugGmUn = db.doc('global/announce').onSnapshot(s => {
      const first = !ugGmInit;
      ugGmInit = true;
      if (!s.exists) return;
      const d = s.data();
      if (!d || !d.t || !d.text) return;
      // Never show old announcements that were already sent before this user joined!
      if (first) {
        if (d.t > ugGmSeen) {
          ugGmSeen = d.t;
          try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
        }
        return;
      }
      if (d.t <= ugGmSeen) return;
      if (d.t < PAGE_JOIN_TIME - 5000 || Date.now() - d.t > 30000) {
        ugGmSeen = d.t;
        try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
        return;
      }
      ugGmSeen = d.t;
      try { localStorage.setItem(GM_KEY, String(ugGmSeen)); localStorage.setItem('orbwars_gmseen', String(ugGmSeen)); } catch (_) {}
      showGlobalBanner(d);
    }, () => {});
  }

  // ---- Global Game Play Counts & Trending Stats (hour / day / week) ----
  const FILE_TO_GAME = {
    'orb-wars.html': 'orb-wars',
    'hotel-50.html': 'hotel-50',
    'portal-defenders-td.html': 'portal-defenders-td',
    'shape-siege.html': 'shape-siege',
    'grid-runner.html': 'grid-runner',
    'beatbash.html': 'beatbash',
    'cubeworld.html': 'cubeworld',
    'chance-lab.html': 'chance-lab',
    'blockforge.html': 'blockforge'
  };
  let playEvents = [];
  let gameTimeDocs = [];
  let playsWatched = false;
  let gameTimeWatched = false;
  const playListeners = new Set();

  const GAME_TO_ACTIVITY = {};
  Object.keys(FILE_TO_GAME).forEach(f => {
    if (PAGE_TO_ACTIVITY[f]) GAME_TO_ACTIVITY[FILE_TO_GAME[f]] = PAGE_TO_ACTIVITY[f];
  });

  function getAnonId() {
    const k = 'ug_anon_id_v1';
    try {
      let v = localStorage.getItem(k);
      if (!v) {
        v = 'an_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(k, v);
      }
      return v;
    } catch (_) {
      return 'an_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getLiveGamePlayers(gameId) {
    const targetAct = GAME_TO_ACTIVITY[gameId];
    if (!targetAct) return 0;
    const now = Date.now();
    const seen = new Set();
    Object.keys(onlineMap).forEach(k => {
      const rec = onlineMap[k];
      if (!rec || rec.active === false || !rec.t) return;
      const age = now - (rec._rxAt || rec.t || 0);
      if (age >= -60000 && age <= 75000 && rec.game === targetAct) {
        seen.add(rec.uid || k);
      }
    });
    return seen.size;
  }

  function computePlayStats() {
    const now = Date.now();
    const HR = 3600000, DAY = 86400000, WK = 604800000;
    const stats = Object.create(null);
    for (const ev of playEvents) {
      if (!ev || !ev.g) continue;
      const g = ev.g;
      if (!stats[g]) stats[g] = { total: 0, hour: 0, day: 0, week: 0, live: 0 };
      stats[g].total++;
      const age = now - (ev.t || 0);
      if (age >= -60000 && age <= HR) stats[g].hour++;
      if (age >= -60000 && age <= DAY) stats[g].day++;
      if (age >= -60000 && age <= WK) stats[g].week++;
    }
    Object.keys(GAME_TO_ACTIVITY).forEach(g => {
      const lv = getLiveGamePlayers(g);
      if (lv > 0) {
        if (!stats[g]) stats[g] = { total: 0, hour: 0, day: 0, week: 0, live: 0 };
        stats[g].live = lv;
      }
    });
    return stats;
  }

  function notifyPlays() {
    const s = computePlayStats();
    playListeners.forEach(fn => { try { fn(s); } catch (_) {} });
  }

  function watchPlays() {
    if (!db) return;
    if (!playsWatched) {
      playsWatched = true;
      try {
        db.collection('play_events').onSnapshot(snap => {
          playEvents = snap.docs.map(d => d.data()).filter(x => x && x.g && x.t);
          notifyPlays();
        }, () => {});
      } catch (_) {}
    }
    if (!gameTimeWatched) {
      gameTimeWatched = true;
      try {
        db.collection('game_time').onSnapshot(snap => {
          gameTimeDocs = snap.docs.map(d => d.data()).filter(x => x && x.g && typeof x.ms === 'number');
          notifyPlays();
        }, () => {});
      } catch (_) {}
    }
  }

  // Per-game active play-time tracker (1 lightweight doc per player per game per hour)
  let gtTimer = null;
  let gtFlushTimer = null;
  let gtLastTick = 0;
  let gtGameId = '';
  let gtHourKey = 0;
  let gtHourMs = 0;
  let gtDirty = false;
  let gtWired = false;

  function gtStorageKey(g, h) { return 'ug_gt_v1_' + g + '_' + h; }
  function loadLocalGtMs(g, h) {
    try { return Math.max(0, +localStorage.getItem(gtStorageKey(g, h)) || 0); } catch (_) { return 0; }
  }
  function saveLocalGtMs(g, h, ms) {
    try { localStorage.setItem(gtStorageKey(g, h), String(Math.round(ms))); } catch (_) {}
  }

  function flushGameTime() {
    if (!db || !gtGameId || gtHourMs <= 0) return;
    const now = Date.now();
    const actor = uid || getAnonId();
    const docId = 'gt_' + gtGameId + '_' + gtHourKey + '_' + actor;
    const rec = {
      g: gtGameId,
      h: gtHourKey,
      t: gtHourKey * 3600000,
      lastT: now,
      u: actor,
      ms: Math.round(gtHourMs)
    };
    gtDirty = false;
    db.doc('game_time/' + docId).set(rec).catch(() => {});
  }

  function startGameTimeTracker(gameId) {
    if (!gameId) return;
    gtGameId = gameId;
    const now = Date.now();
    gtHourKey = Math.floor(now / 3600000);
    gtHourMs = loadLocalGtMs(gtGameId, gtHourKey);
    gtLastTick = now;
    if (!gtTimer) {
      gtTimer = setInterval(() => {
        const t = Date.now();
        if (!isPageActive()) { gtLastTick = t; return; }
        const hNow = Math.floor(t / 3600000);
        if (hNow !== gtHourKey) {
          if (gtDirty) flushGameTime();
          gtHourKey = hNow;
          gtHourMs = loadLocalGtMs(gtGameId, gtHourKey);
        }
        const dt = Math.min(MAX_ACTIVE_STEP_MS, Math.max(0, t - gtLastTick));
        gtLastTick = t;
        if (dt > 0) {
          gtHourMs += dt;
          gtDirty = true;
          saveLocalGtMs(gtGameId, gtHourKey, gtHourMs);
        }
      }, 1000);
    }
    if (!gtFlushTimer) {
      gtFlushTimer = setInterval(() => {
        if (gtDirty) flushGameTime();
      }, 20000);
    }
    if (!gtWired && typeof window !== 'undefined') {
      gtWired = true;
      const onEnd = () => { if (gtDirty) flushGameTime(); };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) onEnd();
        else gtLastTick = Date.now();
      });
      window.addEventListener('pagehide', onEnd);
      window.addEventListener('beforeunload', onEnd);
    }
  }

  function fmtBucketLabel(ts, bucketMs, showDate) {
    const d = new Date(ts);
    if (bucketMs >= 86400000) return `${d.getMonth() + 1}/${d.getDate()}`;
    const hr = d.getHours();
    const mn = String(d.getMinutes()).padStart(2, '0');
    const ap = hr >= 12 ? 'p' : 'a';
    const h12 = (hr % 12) || 12;
    if (bucketMs < 3600000) return `${h12}:${mn}${ap}`;
    if (showDate) return `${d.getMonth() + 1}/${d.getDate()} ${h12}${ap}`;
    return `${h12}${ap}`;
  }

  function getGameSeries(gameId, rawHours) {
    const isAll = rawHours === 'all' || rawHours === 0 || rawHours === '0';
    const now = Date.now();
    let hours = 50;
    if (isAll) {
      let earliest = now;
      for (let i = 0; i < playEvents.length; i++) {
        const ev = playEvents[i];
        if (ev && ev.g === gameId && ev.t > 0 && ev.t < earliest) earliest = ev.t;
      }
      for (let i = 0; i < gameTimeDocs.length; i++) {
        const gt = gameTimeDocs[i];
        if (gt && gt.g === gameId && gt.ms > 0) {
          const ref = gt.t || gt.lastT || 0;
          if (ref > 0 && ref < earliest) earliest = ref;
        }
      }
      const spanH = Math.ceil((now - earliest) / 3600000);
      hours = earliest < now ? Math.max(24, spanH) : 168;
    } else {
      hours = Math.max(1, Math.min(168, Math.round(+rawHours || 50)));
    }
    let bucketMs = 3600000;
    let count = hours;
    if (hours <= 1) { bucketMs = 5 * 60000; count = 12; }
    else if (hours <= 6) { bucketMs = 30 * 60000; count = 12; }
    else if (hours <= 50) { bucketMs = 3600000; count = hours; }
    else if (hours <= 168) { bucketMs = 6 * 3600000; count = Math.ceil(hours / 6); }
    else if (hours <= 720) { bucketMs = 24 * 3600000; count = Math.max(7, Math.ceil(hours / 24)); }
    else {
      const days = Math.ceil(hours / 24);
      const stepDays = Math.max(2, Math.ceil(days / 36));
      bucketMs = stepDays * 24 * 3600000;
      count = Math.max(8, Math.ceil(days / stepDays));
    }

    const endEdge = Math.floor(now / bucketMs) * bucketMs + bucketMs;
    const startEdge = endEdge - count * bucketMs;
    const showDate = hours > 24;
    const buckets = [];
    for (let i = 0; i < count; i++) {
      const tStart = startEdge + i * bucketMs;
      const tEnd = tStart + bucketMs;
      buckets.push({
        tStart,
        tEnd,
        label: fmtBucketLabel(tStart, bucketMs, showDate),
        playersSet: new Set(),
        players: 0,
        plays: 0,
        playTimeMs: 0,
        playTimeMin: 0
      });
    }

    let allTimePlays = 0;
    for (let idx = 0; idx < playEvents.length; idx++) {
      const ev = playEvents[idx];
      if (!ev || ev.g !== gameId) continue;
      allTimePlays++;
      const t = ev.t || 0;
      if (t < startEdge || t >= endEdge) continue;
      const bi = Math.floor((t - startEdge) / bucketMs);
      if (bi >= 0 && bi < count) {
        buckets[bi].plays++;
        buckets[bi].playersSet.add(ev.u || ('anon_' + idx));
      }
    }

    for (let idx = 0; idx < gameTimeDocs.length; idx++) {
      const gt = gameTimeDocs[idx];
      if (!gt || gt.g !== gameId || !(gt.ms > 0)) continue;
      const refT = bucketMs < 3600000 ? (gt.lastT || gt.t || 0) : (gt.t || 0);
      if (refT < startEdge || refT >= endEdge) continue;
      const bi = Math.floor((refT - startEdge) / bucketMs);
      if (bi >= 0 && bi < count) {
        buckets[bi].playTimeMs += gt.ms;
        if (gt.u) buckets[bi].playersSet.add(gt.u);
      }
    }

    const livePlayers = getLiveGamePlayers(gameId);
    if (livePlayers > 0 && count > 0) {
      const lastB = buckets[count - 1];
      const targetAct = GAME_TO_ACTIVITY[gameId];
      Object.keys(onlineMap).forEach(k => {
        const rec = onlineMap[k];
        if (!rec || rec.active === false || !rec.t) return;
        const age = now - (rec._rxAt || rec.t || 0);
        if (age >= -60000 && age <= 75000 && rec.game === targetAct) {
          lastB.playersSet.add(rec.uid || k);
        }
      });
    }

    let totalPlays = 0;
    let peakPlayers = 0;
    let totalPlayTimeMs = 0;
    const out = buckets.map(b => {
      const players = b.playersSet.size;
      const playTimeMin = Math.round((b.playTimeMs / 60000) * 10) / 10;
      totalPlays += b.plays;
      if (players > peakPlayers) peakPlayers = players;
      totalPlayTimeMs += b.playTimeMs;
      return {
        tStart: b.tStart,
        tEnd: b.tEnd,
        label: b.label,
        players,
        plays: b.plays,
        playTimeMin
      };
    });

    return {
      gameId,
      hours,
      bucketMs,
      buckets: out,
      totalPlays,
      peakPlayers: Math.max(peakPlayers, livePlayers),
      livePlayers,
      totalPlayTimeMin: Math.round((totalPlayTimeMs / 60000) * 10) / 10,
      allTimePlays
    };
  }

  async function recordPlay(gameId) {
    if (!gameId) return;
    await init();
    if (!db) return;
    const now = Date.now();
    const id = 'pe_' + gameId + '_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    try {
      await db.doc('play_events/' + id).set({ g: gameId, t: now, u: uid || getAnonId() });
    } catch (_) {}
    // Every 30 games played awards +1 GamePoint!
    if (state.user && !state.banned) {
      try {
        const pk = scopedKey('ug_gp_playcount_v1');
        const next = (+localStorage.getItem(pk) || 0) + 1;
        localStorage.setItem(pk, String(next));
        if (next % 30 === 0) {
          await awardGP(1, '30 games played bonus');
        }
      } catch (_) {}
    }
  }

  function onPlaysChange(fn) {
    playListeners.add(fn);
    if (db) { watchPlays(); try { fn(computePlayStats()); } catch (_) {} }
    else init().then(() => { watchPlays(); try { fn(computePlayStats()); } catch (_) {} });
    return () => playListeners.delete(fn);
  }

  // ---- GamePoints (GP) Main Currency Ledger, Top-Right HUD & Wallet/Send Modal ----
  const roundGP = x => Math.round(+x || 0);
  const fmtGP = n => roundGP(n).toLocaleString();
  let gpTxList = [];
  let gpWatched = false;
  const gpListeners = new Set();
  let gpToastTimer = null;

  function getGP(checkUid, checkUser) {
    const tUid = checkUid !== undefined ? checkUid : (state.user ? uid : '');
    const tKey = checkUser !== undefined ? nk(checkUser) : (state.user ? nk(state.user) : '');
    if (!tUid && !tKey) return 0;
    let total = 0;
    for (const tx of gpTxList) {
      if (!tx || typeof tx.delta !== 'number') continue;
      if ((tUid && tx.toUid && tx.toUid === tUid) || (tKey && tx.toKey && tx.toKey === tKey)) {
        total += tx.delta;
      }
    }
    return Math.max(0, roundGP(total));
  }

  function getRecentGP(limit) {
    if (!state.user) return [];
    const myKey = nk(state.user);
    return gpTxList
      .filter(tx => tx && ((tx.toUid && tx.toUid === uid) || (tx.toKey && tx.toKey === myKey)))
      .sort((a, b) => (b.t || 0) - (a.t || 0))
      .slice(0, limit || 15);
  }

  function notifyGP() {
    const bal = getGP();
    updateGPHud();
    gpListeners.forEach(fn => { try { fn(bal); } catch (_) {} });
  }

  function watchGP() {
    if (!db || gpWatched) return;
    gpWatched = true;
    try {
      db.collection('gp_tx').onSnapshot(snap => {
        gpTxList = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(x => x && typeof x.delta === 'number');
        notifyGP();
      }, () => {});
    } catch (_) {}
  }

  function showGPToast(delta, reason) {
    try {
      ensureGPHud();
      const el = document.getElementById('ug-gp-toast');
      if (!el) return;
      const d = roundGP(delta);
      const sign = d >= 0 ? '+' : '';
      el.innerHTML = `<b>${sign}${fmtGP(d)} GP</b>${reason ? ' · ' + esc(reason) : ''}`;
      el.classList.add('show');
      clearTimeout(gpToastTimer);
      gpToastTimer = setTimeout(() => el.classList.remove('show'), 3200);
    } catch (_) {}
  }

  async function writeGPTx(toUid, toUser, delta, reason, fromUser, fixedId) {
    const d = roundGP(delta);
    if (!db || !d) return;
    const now = Date.now();
    const id = fixedId || ('gp_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8));
    const tx = {
      id,
      toUid: toUid || '',
      toKey: toUser ? nk(toUser) : '',
      toUser: toUser || '',
      delta: d,
      reason: String(reason || '').slice(0, 80),
      from: fromUser || '',
      t: now
    };
    await db.doc('gp_tx/' + id).set(tx);
    // Keep local array immediately fresh even before snapshot fires
    if (!gpTxList.some(x => x.id === id)) gpTxList.push(tx);
    notifyGP();
  }

  const LEVEL_PLAY_MILESTONES = [
    { plays: 100, gp: 1 },
    { plays: 500, gp: 5 },
    { plays: 1000, gp: 5 },
    { plays: 5000, gp: 10 },
    { plays: 10000, gp: 30 }
  ];

  async function checkLevelPlayMilestones(gameKey, levelDoc, playsCount) {
    await init();
    if (!db || !levelDoc || !levelDoc.id) return 0;
    if (levelDoc.status && levelDoc.status !== 'approved') return 0;
    const toUid = levelDoc.authorUid || '';
    const toUser = levelDoc.authorUser || '';
    const toKey = toUser ? nk(toUser) : '';
    if (!toUid && !toKey) return 0;
    const plays = Math.max(0, Math.floor(+(playsCount != null ? playsCount : levelDoc.plays) || 0));
    if (plays < 100) return 0;
    const gk = String(gameKey || 'lvl').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'lvl';
    const lid = String(levelDoc.id).replace(/[^a-z0-9_-]/gi, '');
    if (!lid) return 0;
    const gameLabel = gk === 'gr' ? 'Grid Runner' : (gk === 'bb' ? 'BeatBash' : 'Level');
    const lvlName = String(levelDoc.name || 'Level').slice(0, 28);
    const isMe = !!(state.user && ((toUid && toUid === uid) || (toKey && toKey === nk(state.user))));
    let awardedTotal = 0;
    for (const m of LEVEL_PLAY_MILESTONES) {
      if (plays < m.plays) continue;
      const txId = 'gp_lvl_' + gk + '_' + lid + '_' + m.plays;
      if (gpTxList.some(x => x && x.id === txId)) continue;
      const reason = `${gameLabel} "${lvlName}" hit ${m.plays.toLocaleString()} plays!`;
      try {
        await writeGPTx(toUid, toUser, m.gp, reason, '', txId);
        awardedTotal += m.gp;
        if (isMe) showGPToast(m.gp, reason);
      } catch (_) {}
    }
    return awardedTotal;
  }

  async function awardGP(amount, reason) {
    await init();
    const amt = roundGP(amount);
    if (!amt || amt <= 0 || !state.user || state.banned || !db) return false;
    try {
      await writeGPTx(uid, state.user, amt, reason || 'Reward', '');
      showGPToast(amt, reason || '');
      return true;
    } catch (_) { return false; }
  }

  async function spendGP(amount, reason) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to use GamePoints.' };
    if (state.banned) return { err: 'Banned accounts cannot spend GamePoints.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const amt = roundGP(amount);
    if (!amt || isNaN(amt) || amt <= 0) return { err: 'Invalid GamePoints amount.' };
    const bal = getGP();
    if (bal < amt) return { err: 'Not enough GamePoints! You need ' + fmtGP(amt) + ' GP (you have ' + fmtGP(bal) + ' GP).' };
    try {
      await writeGPTx(uid, state.user, -amt, reason || 'Purchase', '');
      showGPToast(-amt, reason || 'Purchase');
      return { ok: true, balance: getGP() };
    } catch (_) {
      return { err: 'Purchase failed. Please try again.' };
    }
  }

  const VIP_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
  const GP_STORE_PACKS = [
    { id: 'gp_10', kind: 'gp', gp: 10, priceUsd: 1.00, priceLabel: '$1.00', title: '10 GamePoints', badge: 'Starter' },
    { id: 'gp_50', kind: 'gp', gp: 50, priceUsd: 5.00, priceLabel: '$5.00', title: '50 GamePoints', badge: 'Popular' },
    { id: 'gp_100', kind: 'gp', gp: 100, priceUsd: 9.99, priceLabel: '$9.99', title: '100 GamePoints', badge: 'Value' },
    { id: 'gp_500', kind: 'gp', gp: 500, priceUsd: 49.99, priceLabel: '$49.99', title: '500 GamePoints', badge: 'Mega' },
    { id: 'gp_1000', kind: 'gp', gp: 1000, priceUsd: 99.99, priceLabel: '$99.99', title: '1,000 GamePoints', badge: 'Ultimate' },
    { id: 'vip_1m', kind: 'vip', months: 1, gpCost: 50, priceUsd: 5.00, priceLabel: '$5.00', title: 'VIP Membership (1 Month)', badge: 'Stackable' }
  ];

  async function buyVipWithGP() {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to buy VIP.' };
    if (state.banned) return { err: 'Banned accounts cannot buy VIP.' };
    const sp = await spendGP(50, 'VIP Membership (1 Month)');
    if (sp.err) return sp;
    const base = Math.max(Date.now(), Number(state.vipUntil) || 0);
    state.vipUntil = base + VIP_MONTH_MS;
    await saveProfile();
    rememberDeviceAccount();
    return { ok: true, vipUntil: state.vipUntil, daysLeft: Math.ceil((state.vipUntil - Date.now()) / 86400000) };
  }

  async function adminGrantVipMonths(targetUid, targetUser, months) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const m = Math.max(1, Math.min(120, Math.round(+months || 1)));
    let tUid = String(targetUid || '').trim();
    if (!tUid && targetUser) {
      try {
        const ns = await db.doc('names/' + nk(targetUser)).get();
        if (ns && ns.exists && ns.data().uid) tUid = ns.data().uid;
      } catch (_) {}
    }
    if (!tUid) return { err: 'Account not found.' };
    try {
      const ps = await db.doc('profiles/' + tUid).get();
      const cur = (ps && ps.exists && ps.data()) || {};
      const base = Math.max(Date.now(), Number(cur.vipUntil) || 0);
      const nextUntil = base + m * VIP_MONTH_MS;
      await db.doc('profiles/' + tUid).set(Object.assign({}, cur, { vipUntil: nextUntil, t: Date.now() }));
      if (tUid === uid) {
        state.vipUntil = nextUntil;
        notify();
      }
      return { ok: true, vipUntil: nextUntil };
    } catch (_) {
      return { err: 'Could not update VIP duration.' };
    }
  }

  function getNameColor(forUid, forUser) {
    if (forUid && forUid === uid) {
      return (isVipActive(state) || isAdminAccount(state)) && isValidHexColor(state.nameColor) ? state.nameColor.trim() : '';
    }
    if (forUser && state.user && nk(forUser) === nk(state.user)) {
      return (isVipActive(state) || isAdminAccount(state)) && isValidHexColor(state.nameColor) ? state.nameColor.trim() : '';
    }
    const pd = (forUid && profileCacheByUid.get(forUid)) || (forUser && profileCacheByUser.get(nk(forUser))) || null;
    if (!pd) return '';
    if (!isVipActive(pd) && !isAdminAccount(pd)) return '';
    return isValidHexColor(pd.nameColor) ? pd.nameColor.trim() : '';
  }

  function nameHtml(disp, forUid, forUser, fallbackColor) {
    const col = getNameColor(forUid, forUser) || (isValidHexColor(fallbackColor) ? fallbackColor : '');
    if (col) {
      return `<span style="color:${esc(col)};text-shadow:0 0 10px ${esc(col)}66;font-weight:800">${esc(disp || '')}</span>`;
    }
    return `<span>${esc(disp || '')}</span>`;
  }

  // Reusable interactive 2D HSV Rainbow Color Chooser (drag box + rainbow hue slider)
  function hsvToHex(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const to2 = (n) => Math.max(0, Math.min(255, Math.round((n + m) * 255))).toString(16).padStart(2, '0');
    return '#' + to2(r) + to2(g) + to2(b);
  }

  function hexToHsv(hex) {
    const clean = isValidHexColor(hex) ? hex.trim().slice(1) : '00e5ff';
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d !== 0) {
      if (mx === r) h = 60 * (((g - b) / d) % 6);
      else if (mx === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = mx === 0 ? 0 : d / mx;
    return { h, s, v: mx };
  }

  function mountColorPicker(containerEl, initialHex, onChange) {
    if (!containerEl) return null;
    const initColor = isValidHexColor(initialHex) ? initialHex.trim() : '#00e5ff';
    const hsv = hexToHsv(initColor);
    let H = hsv.h, S = hsv.s, V = hsv.v;
    const W = 220, BOX_H = 128, HUE_H = 20;

    containerEl.innerHTML = `
      <div class="ug-cp-wrap" style="display:flex;flex-direction:column;gap:8px;width:${W}px;max-width:100%;user-select:none;-webkit-user-select:none">
        <div style="position:relative;width:${W}px;height:${BOX_H}px;border-radius:10px;overflow:hidden;border:1.5px solid rgba(255,255,255,0.22);cursor:crosshair;touch-action:none">
          <canvas class="ug-cp-sv" width="${W}" height="${BOX_H}" style="display:block;width:100%;height:100%"></canvas>
          <div class="ug-cp-dot" style="position:absolute;width:14px;height:14px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 0 0 1.5px #000,0 2px 6px rgba(0,0,0,.6);transform:translate(-50%,-50%);pointer-events:none"></div>
        </div>
        <div style="position:relative;width:${W}px;height:${HUE_H}px;border-radius:999px;overflow:hidden;border:1.5px solid rgba(255,255,255,0.22);cursor:ew-resize;touch-action:none">
          <canvas class="ug-cp-hue" width="${W}" height="${HUE_H}" style="display:block;width:100%;height:100%"></canvas>
          <div class="ug-cp-hknob" style="position:absolute;top:50%;width:12px;height:${HUE_H - 2}px;border-radius:6px;border:2px solid #fff;box-shadow:0 0 0 1.5px #000;transform:translate(-50%,-50%);pointer-events:none"></div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="ug-cp-swatch" style="width:28px;height:28px;border-radius:8px;border:2px solid #fff;flex-shrink:0"></div>
          <input class="ug-cp-hex" type="text" maxlength="7" value="${esc(initColor)}" style="flex:1;min-width:0;padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(2,6,23,0.85);color:#fff;font:700 13px ui-monospace,monospace;text-transform:uppercase;outline:none">
        </div>
      </div>
    `;

    const svCanvas = containerEl.querySelector('.ug-cp-sv');
    const svCtx = svCanvas.getContext('2d');
    const svDot = containerEl.querySelector('.ug-cp-dot');
    const hueCanvas = containerEl.querySelector('.ug-cp-hue');
    const hueCtx = hueCanvas.getContext('2d');
    const hueKnob = containerEl.querySelector('.ug-cp-hknob');
    const swatch = containerEl.querySelector('.ug-cp-swatch');
    const hexIn = containerEl.querySelector('.ug-cp-hex');

    // Draw static rainbow hue strip
    const hg = hueCtx.createLinearGradient(0, 0, W, 0);
    [0, 60, 120, 180, 240, 300, 360].forEach((deg, idx) => hg.addColorStop(idx / 6, `hsl(${deg},100%,50%)`));
    hueCtx.fillStyle = hg;
    hueCtx.fillRect(0, 0, W, HUE_H);

    function drawSV() {
      svCtx.fillStyle = `hsl(${H},100%,50%)`;
      svCtx.fillRect(0, 0, W, BOX_H);
      const wg = svCtx.createLinearGradient(0, 0, W, 0);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      svCtx.fillStyle = wg;
      svCtx.fillRect(0, 0, W, BOX_H);
      const bg = svCtx.createLinearGradient(0, 0, 0, BOX_H);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(1, '#000000');
      svCtx.fillStyle = bg;
      svCtx.fillRect(0, 0, W, BOX_H);
    }

    function syncUI(fire) {
      drawSV();
      const hex = hsvToHex(H, S, V);
      svDot.style.left = (S * 100).toFixed(2) + '%';
      svDot.style.top = ((1 - V) * 100).toFixed(2) + '%';
      hueKnob.style.left = ((H / 360) * 100).toFixed(2) + '%';
      swatch.style.background = hex;
      swatch.style.boxShadow = `0 0 12px ${hex}`;
      if (document.activeElement !== hexIn) hexIn.value = hex.toUpperCase();
      if (fire && typeof onChange === 'function') onChange(hex);
    }

    const bindDrag = (el, fn) => {
      let down = false;
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        const y = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
        fn(x, y);
      };
      el.addEventListener('pointerdown', (e) => {
        down = true;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        move(e);
      });
      el.addEventListener('pointermove', (e) => { if (down) move(e); });
      const up = () => { down = false; };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };

    bindDrag(svCanvas.parentElement, (x, y) => { S = x; V = 1 - y; syncUI(true); });
    bindDrag(hueCanvas.parentElement, (x) => { H = Math.min(359.9, x * 360); syncUI(true); });

    hexIn.addEventListener('input', () => {
      let v = hexIn.value.trim();
      if (v && v[0] !== '#') v = '#' + v;
      if (isValidHexColor(v)) {
        const p = hexToHsv(v);
        H = p.h; S = p.s; V = p.v;
        syncUI(true);
      }
    });

    syncUI(false);
    return {
      getHex: () => hsvToHex(H, S, V),
      setHex: (hex) => {
        if (!isValidHexColor(hex)) return;
        const p = hexToHsv(hex);
        H = p.h; S = p.s; V = p.v;
        syncUI(false);
      }
    };
  }

  async function adminGrantGP(targetUid, targetUser, rawAmount, reason) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const amt = roundGP(rawAmount);
    if (!amt || isNaN(amt)) return { err: 'Enter a non-zero GamePoints amount.' };
    try {
      await writeGPTx(targetUid || '', targetUser || '', amt, reason || ('Admin grant by @' + state.user), state.user);
      return { ok: true, amount: amt };
    } catch (_) { return { err: 'Could not save GamePoints grant.' }; }
  }

  async function sendGP(targetUid, targetUser, rawAmount) {
    await init();
    if (!state.user) return { err: 'Sign in first to send GamePoints.' };
    if (state.banned) return { err: 'Banned accounts cannot send GamePoints.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const tKey = nk(targetUser || '');
    if (!tKey) return { err: 'Pick a recipient account.' };
    if (tKey === nk(state.user) || (targetUid && targetUid === uid)) return { err: 'You cannot send GamePoints to yourself.' };
    const amt = roundGP(rawAmount);
    if (!amt || isNaN(amt) || amt <= 0) return { err: 'Enter a valid amount greater than 0.' };
    const bal = getGP();
    if (amt > bal) return { err: 'Not enough GamePoints (you have ' + fmtGP(bal) + ' GP).' };

    const tax = roundGP(amt * 0.10);
    const ug2Share = roundGP(tax * 0.25);
    const ug1Share = Math.max(0, tax - ug2Share);
    const net = Math.max(0, amt - tax);

    try {
      // 1. Deduct full amount from sender
      await writeGPTx(uid, state.user, -amt, 'Sent to @' + targetUser, state.user);
      // 2. Credit 90% to recipient
      await writeGPTx(targetUid || '', targetUser, net, 'Received from @' + state.user, state.user);
      // 3. Credit 7.5% (3/4 of 10% tax) to UltimateGames
      if (ug1Share > 0) {
        await writeGPTx('', 'ultimategames', ug1Share, 'Transfer tax from @' + state.user, state.user);
      }
      // 4. Credit 2.5% (1/4 of 10% tax) to UltimateGames2
      if (ug2Share > 0) {
        await writeGPTx('', 'ultimategames2', ug2Share, 'Transfer tax (1/4) from @' + state.user, state.user);
      }
      showGPToast(-amt, 'Sent ' + fmtGP(net) + ' GP to @' + targetUser);
      return { ok: true, net, tax, ug1Share, ug2Share };
    } catch (_) {
      return { err: 'Transfer failed. Try again.' };
    }
  }

  let _gpSvgSeq = 0;
  function gpIconHtml(size) {
    const sz = size || 17;
    const gid = 'uggp_' + (++_gpSvgSeq);
    return `<span class="ug-gp-ic" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#38e8ff"/><stop offset="52%" stop-color="#00ffc8"/><stop offset="100%" stop-color="#39ff14"/></linearGradient></defs><polygon points="12,1.2 21.8,9.2 12,22.8 2.2,9.2" fill="url(#${gid})" stroke="#d9fff5" stroke-width="1.15" stroke-linejoin="round"/><polygon points="12,1.2 16.5,9.2 12,14.2 7.5,9.2" fill="#ffffff" opacity="0.34"/><polyline points="2.6,9.2 12,14.2 21.4,9.2" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.9"/></svg></span>`;
  }

  function ensureGPHud() {
    if (typeof document === 'undefined' || !document.body) return;
    if (!document.getElementById('ug-gp-css')) {
      const st = document.createElement('style');
      st.id = 'ug-gp-css';
      st.textContent = `
        @keyframes ugGpGlow {
          0%, 100% { filter: drop-shadow(0 0 5px rgba(56,232,255,.85)) drop-shadow(0 0 10px rgba(57,255,20,.55)); }
          50% { filter: drop-shadow(0 0 8px rgba(0,255,200,.95)) drop-shadow(0 0 15px rgba(57,255,20,.85)); }
        }
        .ug-gp-ic{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;animation:ugGpGlow 2.4s ease-in-out infinite}
        .ug-gp-ic svg{width:100%;height:100%;display:block;overflow:visible}
        #ug-top-hud-wrap{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 10px);right:12px;z-index:2147483645;
          display:inline-flex;align-items:center;gap:7px;
        }
        #ug-gp-hud,#ug-online-hud{
          display:inline-flex;align-items:center;gap:6px;
          padding:6px 13px;border-radius:999px;cursor:pointer;
          background:linear-gradient(135deg, rgba(6,16,32,.93), rgba(6,24,24,.92));
          border:1.5px solid rgba(0,255,198,.72);
          color:#c8fff4;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          font-size:13px;font-weight:900;letter-spacing:.01em;
          box-shadow:0 4px 18px rgba(0,0,0,.48), 0 0 16px rgba(56,232,255,.28), 0 0 22px rgba(57,255,20,.18);
          backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
          transition:transform .14s, box-shadow .14s;
        }
        #ug-online-hud{
          display:none;
          border-color:rgba(74,222,128,.78);
          padding:6px 11px;
        }
        #ug-gp-hud:hover,#ug-online-hud:hover{transform:translateY(-1px);box-shadow:0 6px 22px rgba(0,0,0,.55), 0 0 22px rgba(56,232,255,.5), 0 0 28px rgba(57,255,20,.35)}
        .ug-on-pulse{
          width:9px;height:9px;border-radius:50%;background:#22c55e;flex-shrink:0;
          box-shadow:0 0 0 0 rgba(34,197,94,.75);
          animation:ugOnPulse 1.8s infinite;
        }
        @keyframes ugOnPulse{
          0%{box-shadow:0 0 0 0 rgba(34,197,94,.75)}
          70%{box-shadow:0 0 0 7px rgba(34,197,94,0)}
          100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}
        }
        #ug-gp-val{
          background:linear-gradient(90deg, #5eeeff, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        #ug-gp-toast{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 52px);right:12px;z-index:2147483645;
          padding:7px 12px;border-radius:12px;pointer-events:none;
          background:rgba(6,18,32,.95);border:1px solid rgba(0,255,198,.72);
          color:#c8fff4;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          font-size:12.5px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.5), 0 0 14px rgba(57,255,20,.22);
          opacity:0;transform:translateY(-6px);transition:opacity .25s, transform .25s;
        }
        #ug-gp-toast.show{opacity:1;transform:translateY(0)}
        #ug-gp-modal{
          position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;
          padding:16px;background:rgba(3,6,16,.76);backdrop-filter:blur(10px);
          font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
        }
        #ug-gp-modal.open{display:flex}
        .ug-gp-card{
          width:min(440px,95vw);max-height:88vh;overflow-y:auto;border-radius:20px;padding:20px;
          background:rgba(8,15,32,.97);border:1.5px solid rgba(0,255,198,.55);color:#f1f5f9;
          box-shadow:0 18px 56px rgba(0,0,0,.7), 0 0 28px rgba(56,232,255,.22), 0 0 36px rgba(57,255,20,.14);
        }
        .ug-gp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
        .ug-gp-head h2{
          margin:0;font-size:20px;font-weight:900;display:inline-flex;align-items:center;gap:8px;
          background:linear-gradient(90deg, #5eeeff, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        .ug-gp-x{all:unset;cursor:pointer;font-size:22px;color:#94a3b8;padding:2px 8px;border-radius:8px}
        .ug-gp-x:hover{color:#fff;background:rgba(255,255,255,.1)}
        .ug-gp-bal{
          text-align:center;padding:14px;border-radius:14px;margin-bottom:14px;
          background:linear-gradient(135deg,rgba(56,232,255,.14),rgba(57,255,20,.12));
          border:1px solid rgba(0,255,198,.38);
        }
        .ug-gp-bal b{
          display:inline-flex;align-items:center;justify-content:center;gap:8px;
          font-size:30px;font-weight:900;
          background:linear-gradient(90deg, #5eeeff, #00ffc8, #39ff14);
          -webkit-background-clip:text;background-clip:text;color:transparent;
        }
        .ug-gp-bal span{display:block;font-size:12px;color:#cbd5e1;margin-top:2px}
        .ug-gp-lbl{display:block;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin:10px 0 4px}
        .ug-gp-in,.ug-gp-sel{
          width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;
          border:1px solid rgba(255,255,255,.18);background:#070c1c;color:#fff;font:inherit;font-size:14px;outline:none;
        }
        .ug-gp-in:focus,.ug-gp-sel:focus{border-color:#00ffc8}
        .ug-gp-tax{
          margin-top:8px;padding:9px 11px;border-radius:10px;font-size:12px;line-height:1.45;
          background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);color:#cbd5e1;
        }
        .ug-gp-btn{
          width:100%;margin-top:10px;padding:11px 14px;border:0;border-radius:11px;cursor:pointer;
          font:inherit;font-weight:900;font-size:14px;
          background:linear-gradient(90deg,#38e8ff,#39ff14);color:#031510;
        }
        .ug-gp-btn:hover{filter:brightness(1.08)}
        .ug-gp-btn:disabled{opacity:.45;cursor:not-allowed}
        .ug-gp-err{color:#fca5a5;font-size:12.5px;font-weight:700;margin-top:6px;min-height:16px}
        .ug-gp-ok{color:#86efac;font-size:12.5px;font-weight:700;margin-top:6px;min-height:16px}
        .ug-gp-hist{margin-top:12px;display:flex;flex-direction:column;gap:5px;max-height:170px;overflow-y:auto}
        .ug-gp-row{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.04)}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    let wrap = document.getElementById('ug-top-hud-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'ug-top-hud-wrap';
      document.body.appendChild(wrap);
    }
    if (!document.getElementById('ug-online-hud')) {
      const ob = document.createElement('button');
      ob.id = 'ug-online-hud';
      ob.type = 'button';
      ob.title = 'View All Currently Online Accounts (Admin)';
      ob.innerHTML = '<span class="ug-on-pulse" aria-hidden="true"></span><span id="ug-on-cnt" style="color:#86efac">0</span>';
      ob.onclick = () => openOnlinePlayersModal();
      wrap.appendChild(ob);
    }
    if (!document.getElementById('ug-gp-hud')) {
      const btn = document.createElement('button');
      btn.id = 'ug-gp-hud';
      btn.type = 'button';
      btn.title = 'GamePoints Wallet & Send';
      btn.innerHTML = gpIconHtml(18) + '<span id="ug-gp-val">0</span><span>GP</span>';
      btn.onclick = () => openGPModal();
      wrap.appendChild(btn);
    }
    if (!document.getElementById('ug-gp-toast')) {
      const t = document.createElement('div');
      t.id = 'ug-gp-toast';
      document.body.appendChild(t);
    }
    if (!document.getElementById('ug-gp-modal')) {
      const m = document.createElement('div');
      m.id = 'ug-gp-modal';
      m.innerHTML = '<div class="ug-gp-card" id="ug-gp-body"></div>';
      m.onclick = e => { if (e.target === m) m.classList.remove('open'); };
      document.body.appendChild(m);
    }
  }

  function countCurrentlyOnline() {
    const now = Date.now();
    const seen = new Set();
    for (const [k, rec] of Object.entries(onlineMap)) {
      if (!rec || now - freshTime(rec) >= ONLINE_MS) continue;
      const key = rec.user ? nk(rec.user) : k;
      if (key) seen.add(key);
    }
    if (state.user && !state.banned) seen.add(nk(state.user));
    return seen.size;
  }

  async function openOnlinePlayersModal() {
    ensureGPHud();
    if (!state.user || state.banned || !isAdminAccount(state)) return;
    const modal = document.getElementById('ug-gp-modal');
    const body = document.getElementById('ug-gp-body');
    if (!modal || !body) return;
    modal.classList.add('open');

    const now = Date.now();
    const profByUid = Object.create(null);
    const profByKey = Object.create(null);
    try {
      if (db) {
        const ps = await db.collection('profiles').get();
        ps.docs.forEach(d => {
          const v = d.data();
          if (!v) return;
          if (v.uid || d.id) profByUid[v.uid || d.id] = v;
          if (v.user) profByKey[nk(v.user)] = v;
        });
      }
    } catch (_) {}

    const list = [];
    const seen = new Set();
    const addEntry = (id, rec, prof) => {
      const u = (prof && prof.user) || (rec && rec.user) || '';
      const dedupeKey = u ? nk(u) : id;
      if (!dedupeKey || seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      const disp = (prof && prof.disp) || (rec && rec.disp) || u || 'Player';
      const av = (prof && prof.avatar) || (rec && rec.avatar) || '';
      const isAdm = !!(prof && isAdminAccount(prof));
      const isSelf = !!(state.user && u && nk(u) === nk(state.user));
      const sessMs = (rec && rec.sessionStart && now >= rec.sessionStart) ? (now - rec.sessionStart) : 0;
      list.push({
        uid: (prof && prof.uid) || id,
        user: u,
        disp,
        av,
        ver: !!(prof && prof.verified),
        vip: !!(prof && prof.vip),
        adm: isAdm,
        isSelf,
        sessMs
      });
    };

    for (const [k, rec] of Object.entries(onlineMap)) {
      if (!rec || now - freshTime(rec) >= ONLINE_MS) continue;
      const prof = profByUid[k] || (rec.user ? profByKey[nk(rec.user)] : null) || null;
      if (prof && prof.banned) continue;
      addEntry(k, rec, prof);
    }
    if (state.user && !state.banned) {
      addEntry(uid, onlineMap[uid] || { user: state.user, disp: state.disp, sessionStart: state.sessionStart || now }, {
        uid, user: state.user, disp: state.disp, avatar: state.avatar, verified: state.verified, vip: state.vip, isAdmin: state.isAdmin
      });
    }

    list.sort((a, b) => (b.isSelf - a.isSelf) || (b.adm - a.adm) || a.disp.localeCompare(b.disp));

    const fmtDur = ms => {
      const s = Math.max(0, Math.floor(ms / 1000));
      if (s < 60) return s + 's';
      const m = Math.floor(s / 60);
      if (m < 60) return m + 'm';
      return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
    };

    const rows = list.map(p => `
      <div class="ug-gp-row" style="align-items:center;padding:8px 10px;border:1px solid rgba(74,222,128,.22)">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          ${avatarHtml(p.av, p.disp, 26)}
          <div style="min-width:0">
            <div style="display:flex;align-items:center;gap:4px;font-weight:900;font-size:13.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${badgeHtml(p.ver, p.vip, p.adm)}
              <span>${esc(p.disp)}</span>
              ${p.isSelf ? '<span style="color:#38bdf8;font-size:11px">(YOU)</span>' : ''}
            </div>
            <div style="font-size:11.5px;color:#94a3b8">@${esc(p.user || 'guest')}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          ${p.sessMs > 0 ? `<span style="font-size:11px;color:#7dd3fc;font-weight:700">${fmtDur(p.sessMs)}</span>` : ''}
          <span class="ug-on-pulse" title="Online now"></span>
        </div>
      </div>`).join('');

    body.innerHTML = `
      <div class="ug-gp-head">
        <h2 style="gap:9px"><span class="ug-on-pulse" style="width:11px;height:11px"></span><span>Online Now (${list.length})</span></h2>
        <button class="ug-gp-x" id="ug-on-x" type="button">&times;</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:58vh;overflow-y:auto">
        ${rows || '<p style="color:#94a3b8;font-size:13px;text-align:center;margin:12px 0">No other accounts online right now.</p>'}
      </div>
      <button class="ug-gp-btn" id="ug-on-ref" type="button" style="margin-top:12px">↻ Refresh Online List</button>
    `;
    document.getElementById('ug-on-x').onclick = () => modal.classList.remove('open');
    document.getElementById('ug-on-ref').onclick = () => openOnlinePlayersModal();
  }

  function updateGPHud() {
    ensureGPHud();
    const valEl = document.getElementById('ug-gp-val');
    if (valEl) valEl.textContent = state.user ? fmtGP(getGP()) : '0';
    const onBtn = document.getElementById('ug-online-hud');
    const onCnt = document.getElementById('ug-on-cnt');
    const showAdm = !!(state.user && !state.banned && isAdminAccount(state));
    if (onBtn) onBtn.style.display = showAdm ? 'inline-flex' : 'none';
    if (showAdm && onCnt) onCnt.textContent = String(countCurrentlyOnline());
  }

  let _gpModalTab = 'store';

  function confirmPurchase(opts) {
    return new Promise((resolve) => {
      if (typeof document === 'undefined') { resolve(false); return; }
      const o = opts || {};
      const isReal = !!o.isRealMoney;
      const title = String(o.title || 'Purchase');
      const costText = String(o.costText || (isReal ? (o.priceLabel || '$0.00 USD') : ((o.gpCost || 0) + ' GP')));
      const details = Array.isArray(o.details) ? o.details : (o.desc ? [String(o.desc)] : []);
      const bal = getGP();
      const afterBal = !isReal && o.gpCost ? Math.max(0, bal - Number(o.gpCost)) : bal;

      const old = document.getElementById('ug-confirm-buy-modal');
      if (old && old.parentNode) old.parentNode.removeChild(old);

      const overlay = document.createElement('div');
      overlay.id = 'ug-confirm-buy-modal';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(2,6,23,.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';
      const card = document.createElement('div');
      card.style.cssText = `width:min(410px,94vw);max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,#0f172a,#070d1c);border:2px solid ${isReal ? '#00e5ff' : '#ffd400'};border-radius:18px;padding:18px 18px 16px;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.75),0 0 28px ${isReal ? 'rgba(0,229,255,.28)' : 'rgba(255,212,0,.22)'};`;
      overlay.appendChild(card);
      document.body.appendChild(overlay);

      const finish = (ok) => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        resolve(!!ok);
      };
      overlay.onclick = (e) => { if (e.target === overlay) finish(false); };

      const detailsHtml = details.length
        ? `<ul style="margin:8px 0 12px 18px;padding:0;font-size:13px;color:#e2e8f0;line-height:1.5">${details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>`
        : '';

      const costBanner = isReal
        ? `<div style="padding:10px 12px;border-radius:12px;background:rgba(0,229,255,.12);border:1.5px solid rgba(0,229,255,.45);margin-bottom:12px">
             <div style="font-size:11px;font-weight:800;color:#67e8f9;text-transform:uppercase;letter-spacing:.6px">💳 Real Money Cost (USD)</div>
             <div style="font-size:20px;font-weight:900;color:#fff;margin-top:2px">${esc(costText)}</div>
             <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px">This costs real US dollars (not free in-game points).</div>
           </div>`
        : `<div style="padding:10px 12px;border-radius:12px;background:rgba(57,255,20,.1);border:1.5px solid rgba(57,255,20,.4);margin-bottom:12px">
             <div style="font-size:11px;font-weight:800;color:#86efac;text-transform:uppercase;letter-spacing:.6px">💎 GamePoints Cost</div>
             <div style="font-size:20px;font-weight:900;color:#fff;margin-top:2px">${esc(costText)}</div>
             <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px">Your balance: <b>${fmtGP(bal)} GP</b> → After purchase: <b style="color:#86efac">${fmtGP(afterBal)} GP</b></div>
           </div>`;

      function renderStep1() {
        card.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
            <span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.1);color:#94a3b8">STEP 1 OF 2 · REVIEW ITEM</span>
            <button type="button" id="ug-cb-x" style="background:none;border:0;color:#94a3b8;font-size:22px;cursor:pointer;line-height:1">&times;</button>
          </div>
          <div style="font-size:18px;font-weight:900;color:#fff;margin-bottom:6px">${esc(title)}</div>
          <div style="font-size:12.5px;color:#94a3b8;font-weight:700;margin-bottom:4px">What you are buying:</div>
          ${detailsHtml}
          ${costBanner}
          <div style="display:flex;gap:8px">
            <button type="button" id="ug-cb-no" style="flex:1;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#cbd5e1;font:800 13.5px system-ui,sans-serif;cursor:pointer">Cancel</button>
            <button type="button" id="ug-cb-next" style="flex:1.4;padding:10px 12px;border-radius:11px;border:0;background:linear-gradient(135deg,${isReal ? '#00e5ff,#39ff14' : '#ffd400,#f59e0b'});color:#061218;font:900 13.5px system-ui,sans-serif;cursor:pointer">Continue →</button>
          </div>
        `;
        card.querySelector('#ug-cb-x').onclick = () => finish(false);
        card.querySelector('#ug-cb-no').onclick = () => finish(false);
        card.querySelector('#ug-cb-next').onclick = () => renderStep2();
      }

      function renderStep2() {
        card.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
            <span style="font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;background:rgba(255,212,0,.18);color:#fde047">STEP 2 OF 2 · FINAL CONFIRMATION</span>
            <button type="button" id="ug-cb-x" style="background:none;border:0;color:#94a3b8;font-size:22px;cursor:pointer;line-height:1">&times;</button>
          </div>
          <div style="font-size:17px;font-weight:900;color:#fde047;margin-bottom:6px">Are you sure you want to buy this?</div>
          <div style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);font-size:13px;color:#e2e8f0;line-height:1.5;margin-bottom:10px">
            <div><b>Item:</b> ${esc(title)}</div>
            <div><b>Cost:</b> <span style="color:${isReal ? '#67e8f9' : '#86efac'};font-weight:900">${esc(costText)}${isReal ? ' (Real Money)' : ''}</span></div>
            <div><b>Account:</b> @${esc(state.user || 'guest')}</div>
          </div>
          <label style="display:flex;align-items:flex-start;gap:9px;padding:9px 10px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);font-size:12.5px;color:#cbd5e1;cursor:pointer;margin-bottom:12px;line-height:1.4">
            <input type="checkbox" id="ug-cb-ack" style="margin-top:2px;width:16px;height:16px;accent-color:#39ff14;flex-shrink:0">
            <span>I reviewed what I am buying and confirm spending <b>${esc(costText)}</b>${isReal ? ' in real money' : ''}.</span>
          </label>
          <div style="display:flex;gap:8px">
            <button type="button" id="ug-cb-back" style="flex:1;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#cbd5e1;font:800 13px system-ui,sans-serif;cursor:pointer">← Back</button>
            <button type="button" id="ug-cb-go" disabled style="flex:1.5;padding:10px 12px;border-radius:11px;border:0;background:linear-gradient(135deg,#39ff14,#00e5ff);color:#041510;font:900 13.5px system-ui,sans-serif;cursor:not-allowed;opacity:.45">✓ Confirm Purchase</button>
          </div>
        `;
        card.querySelector('#ug-cb-x').onclick = () => finish(false);
        card.querySelector('#ug-cb-back').onclick = () => renderStep1();
        const ack = card.querySelector('#ug-cb-ack');
        const goBtn = card.querySelector('#ug-cb-go');
        ack.onchange = () => {
          goBtn.disabled = !ack.checked;
          goBtn.style.opacity = ack.checked ? '1' : '.45';
          goBtn.style.cursor = ack.checked ? 'pointer' : 'not-allowed';
        };
        goBtn.onclick = () => { if (ack.checked) finish(true); };
      }

      renderStep1();
    });
  }

  function openStoreModal(errMsg, okMsg) {
    return openGPModal(errMsg, okMsg, 'store');
  }

  async function openGPModal(errMsg, okMsg, forceTab) {
    ensureGPHud();
    if (forceTab === 'store' || forceTab === 'send') _gpModalTab = forceTab;
    const modal = document.getElementById('ug-gp-modal');
    const body = document.getElementById('ug-gp-body');
    if (!modal || !body) return;
    modal.classList.add('open');

    if (!state.user) {
      body.innerHTML = `
        <div class="ug-gp-head"><h2>${gpIconHtml(22)}<span>GamePoints Store</span></h2><button class="ug-gp-x" id="ug-gp-x" type="button">&times;</button></div>
        <p style="color:#cbd5e1;font-size:14px;line-height:1.5;margin:0 0 12px">Sign in to an UltimateGames account to buy GamePoints, unlock VIP, and use in-game shops!</p>
        <a href="./index.html" style="display:block;text-align:center;text-decoration:none" class="ug-gp-btn">Go to UltimateGames Sign In</a>
      `;
      document.getElementById('ug-gp-x').onclick = () => modal.classList.remove('open');
      return;
    }

    const bal = getGP();
    const st = getState();
    const isAdm = !!st.admin;
    const vipStatusText = st.vipPerm
      ? '👑 Permanent VIP Active'
      : (st.vip ? `👑 VIP Active · ${st.vipDaysLeft} day${st.vipDaysLeft === 1 ? '' : 's'} left` : 'Not VIP yet');

    const tabsHtml = `
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <button type="button" id="ug-gpt-store" style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid ${_gpModalTab === 'store' ? '#39ff14' : 'rgba(255,255,255,.15)'};background:${_gpModalTab === 'store' ? 'rgba(57,255,20,.16)' : 'rgba(255,255,255,.05)'};color:${_gpModalTab === 'store' ? '#86efac' : '#cbd5e1'};font:800 13px system-ui,sans-serif;cursor:pointer">🛒 Store & VIP</button>
        <button type="button" id="ug-gpt-send" style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid ${_gpModalTab === 'send' ? '#00e5ff' : 'rgba(255,255,255,.15)'};background:${_gpModalTab === 'send' ? 'rgba(0,229,255,.16)' : 'rgba(255,255,255,.05)'};color:${_gpModalTab === 'send' ? '#67e8f9' : '#cbd5e1'};font:800 13px system-ui,sans-serif;cursor:pointer">💸 Send & History</button>
      </div>
    `;

    if (_gpModalTab === 'store') {
      let payLinks = {};
      let pendingOrders = [];
      try {
        const cfgSnap = await db.doc('store_config/links').get();
        if (cfgSnap && cfgSnap.exists && cfgSnap.data()) payLinks = cfgSnap.data();
        if (isAdm) {
          const ordSnap = await db.collection('store_orders').get();
          pendingOrders = (ordSnap.docs || []).map(d => Object.assign({ id: d.id }, d.data())).filter(o => o && o.status === 'pending').sort((a, b) => (b.t || 0) - (a.t || 0));
        }
      } catch (_) {}

      const gpPacks = GP_STORE_PACKS.filter(p => p.kind === 'gp');
      const vipPack = GP_STORE_PACKS.find(p => p.kind === 'vip');

      const packsHtml = gpPacks.map(p => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(0,229,255,.22)">
          <div style="display:flex;align-items:center;gap:9px;min-width:0">
            ${gpIconHtml(24)}
            <div>
              <div style="font-weight:900;font-size:14.5px;color:#fff">${esc(p.title)} <span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(0,229,255,.15);color:#67e8f9;font-weight:800;margin-left:4px">${esc(p.badge)}</span></div>
              <div style="font-size:11.5px;color:#94a3b8">Real-money store pack</div>
            </div>
          </div>
          <button type="button" data-buy-pack="${esc(p.id)}" style="padding:8px 13px;border-radius:10px;border:0;background:linear-gradient(135deg,#00e5ff,#39ff14);color:#03121a;font:900 13.5px system-ui,sans-serif;cursor:pointer;white-space:nowrap">${esc(p.priceLabel)}</button>
        </div>
      `).join('');

      const adminOrdersHtml = isAdm ? `
        <details style="margin-top:14px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,212,0,.28)">
          <summary style="cursor:pointer;font-weight:800;font-size:12.5px;color:#fde047">⚙ Admin Real-Money Store Setup & Orders (${pendingOrders.length} pending)</summary>
          <div style="margin-top:10px;font-size:11.5px;color:#cbd5e1;line-height:1.45">
            Paste real <b>Stripe Payment Links</b> or <b>PayPal</b> checkout URLs for each pack (optional):
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">
            ${GP_STORE_PACKS.map(p => `<div style="display:flex;align-items:center;gap:6px"><span style="width:92px;font-size:11px;color:#94a3b8;flex-shrink:0">${esc(p.title.replace(' Membership (1 Month)', ' 1M'))} (${esc(p.priceLabel)})</span><input data-paylink="${esc(p.id)}" type="url" value="${esc(payLinks[p.id] || '')}" placeholder="https://buy.stripe.com/..." style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(2,6,23,.8);color:#fff;font-size:11.5px"></div>`).join('')}
          </div>
          <button type="button" id="ug-save-paylinks" class="ug-gp-btn" style="margin-top:8px;padding:8px;font-size:12px">💾 Save Payment Links</button>
          <div style="margin-top:12px;font-weight:800;font-size:12px;color:#e2e8f0">Pending Real-Money Orders</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;max-height:160px;overflow-y:auto">
            ${pendingOrders.length ? pendingOrders.map(o => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;border-radius:9px;background:rgba(2,6,23,.7);border:1px solid rgba(255,255,255,.1);font-size:11.5px">
                <div><b>@${esc(o.user)}</b> · ${esc(o.title)} <span style="color:#86efac">(${esc(o.priceLabel)})</span><br><span style="color:#64748b">Order #${esc(o.id.slice(-6))}</span></div>
                <div style="display:flex;gap:4px">
                  <button type="button" data-ord-ok="${esc(o.id)}" style="padding:4px 8px;border-radius:7px;border:0;background:#22c55e;color:#052e16;font-weight:800;font-size:11px;cursor:pointer">✓ Fulfill</button>
                  <button type="button" data-ord-no="${esc(o.id)}" style="padding:4px 8px;border-radius:7px;border:0;background:#ef4444;color:#fff;font-weight:800;font-size:11px;cursor:pointer">✕</button>
                </div>
              </div>`).join('') : '<div style="font-size:11.5px;color:#64748b">No pending orders.</div>'}
          </div>
        </details>
      ` : '';

      body.innerHTML = `
        <div class="ug-gp-head"><h2>${gpIconHtml(22)}<span>GamePoints Store</span></h2><button class="ug-gp-x" id="ug-gp-x" type="button">&times;</button></div>
        <div class="ug-gp-bal">
          <b>${gpIconHtml(28)}<span>${fmtGP(bal)} GP</span></b>
          <span>@${esc(state.user)} · ${esc(vipStatusText)}</span>
        </div>
        ${tabsHtml}
        <div class="ug-gp-err" id="ug-gp-err">${esc(errMsg || '')}</div>
        <div class="ug-gp-ok" id="ug-gp-ok">${esc(okMsg || '')}</div>

        <div style="padding:12px 13px;border-radius:14px;background:linear-gradient(135deg,rgba(255,212,0,.14),rgba(245,158,11,.08));border:1.5px solid rgba(255,212,0,.45);margin-bottom:12px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="font-weight:900;font-size:15px;color:#fde047">👑 VIP Membership (1 Month)</div>
            <span style="font-size:11px;font-weight:800;color:#fef08a;background:rgba(255,212,0,.18);padding:2px 8px;border-radius:999px">Stackable! Buy more months anytime</span>
          </div>
          <ul style="margin:7px 0 10px 18px;padding:0;font-size:12px;color:#e2e8f0;line-height:1.5">
            <li><b>Unlimited User-Made Games</b> (up to 5 new games/day, no 10 GP fee)</li>
            <li><b>Orb Wars Custom Rainbow Color Chooser</b> (drag any color!)</li>
            <li><b>Custom Account Name Color</b> across UltimateGames & Chat</li>
            <li><b>Golden VIP Crown Badge</b> next to your name</li>
          </ul>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="ug-buy-vip-gp" style="flex:1;min-width:130px;padding:9px 12px;border-radius:10px;border:0;background:linear-gradient(135deg,#ffd400,#f59e0b);color:#1c1100;font:900 13px system-ui,sans-serif;cursor:pointer">👑 Buy 1 Month · 50 GP</button>
            <button type="button" data-buy-pack="${esc(vipPack.id)}" style="flex:1;min-width:130px;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,212,0,.55);background:rgba(255,212,0,.12);color:#fef08a;font:900 13px system-ui,sans-serif;cursor:pointer">💳 Buy 1 Month · $5.00</button>
          </div>
        </div>

        <div class="ug-gp-lbl" style="margin-top:4px">Buy GamePoints (Real Money · USD)</div>
        <div style="display:flex;flex-direction:column;gap:8px">${packsHtml}</div>
        <div id="ug-checkout-box" style="margin-top:10px"></div>
        ${adminOrdersHtml}
      `;

      document.getElementById('ug-gp-x').onclick = () => modal.classList.remove('open');
      document.getElementById('ug-gpt-store').onclick = () => openGPModal('', '', 'store');
      document.getElementById('ug-gpt-send').onclick = () => openGPModal('', '', 'send');

      document.getElementById('ug-buy-vip-gp').onclick = async () => {
        const ok = await confirmPurchase({
          title: '👑 VIP Membership (1 Month)',
          isRealMoney: false,
          gpCost: 50,
          costText: '50 GamePoints',
          details: [
            'Adds +30 days of VIP Membership (stackable — buy more months anytime!)',
            'Unlimited User-Made Games (up to 5 new games/day with no 10 GP fee)',
            'Orb Wars Custom Rainbow Color Chooser (drag any color)',
            'Custom Account Name Color across UltimateGames & Chat + Golden VIP Crown'
          ]
        });
        if (!ok) return;
        const res = await buyVipWithGP();
        if (res.err) openGPModal(res.err, '', 'store');
        else openGPModal('', `👑 VIP activated! You now have ${res.daysLeft} days of VIP remaining.`, 'store');
      };

      const checkoutBox = document.getElementById('ug-checkout-box');
      body.querySelectorAll('[data-buy-pack]').forEach(btn => {
        btn.onclick = async () => {
          const p = GP_STORE_PACKS.find(x => x.id === btn.dataset.buyPack);
          if (!p || !checkoutBox) return;
          const packDetails = p.kind === 'vip'
            ? [
                'Adds +30 days of VIP Membership (stackable — buy more months anytime!)',
                'Unlimited User-Made Games (up to 5 new games/day, free)',
                'Orb Wars Rainbow Color Chooser + Custom Account Name Color + VIP Crown'
              ]
            : [
                `Credits +${fmtGP(p.gp)} GamePoints to @${state.user} once payment is completed`,
                'Use GamePoints for VIP, Chance Lab Credits, Orb Wars Boosts, and creating extra User Games',
                'Non-refundable once credited to your UltimateGames account'
              ];
          const ok = await confirmPurchase({
            title: p.title,
            isRealMoney: true,
            priceLabel: p.priceLabel + ' USD',
            costText: p.priceLabel + ' USD',
            details: packDetails
          });
          if (!ok) return;
          const url = String(payLinks[p.id] || '').trim();
          const hasRealUrl = /^https?:\/\//i.test(url);
          checkoutBox.innerHTML = `
            <div style="padding:12px;border-radius:12px;background:rgba(2,6,23,.92);border:1.5px solid #00e5ff;font-size:12.5px;color:#e2e8f0;line-height:1.5">
              <div style="font-weight:900;color:#67e8f9;font-size:14px;margin-bottom:4px">💳 Final Step · ${esc(p.title)} (${esc(p.priceLabel)} USD)</div>
              <div>Account: <b>@${esc(state.user)}</b></div>
              ${hasRealUrl
                ? `<p style="margin:6px 0;color:#cbd5e1">Click below to complete your real <b>${esc(p.priceLabel)}</b> payment securely, then click <b>Submit Order Receipt</b> so your account is credited.</p>
                   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                     <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;text-decoration:none;padding:9px 12px;border-radius:10px;background:linear-gradient(135deg,#00e5ff,#39ff14);color:#03121a;font:900 13px system-ui,sans-serif">Open Secure Payment (${esc(p.priceLabel)}) ↗</a>
                     <button type="button" id="ug-submit-order" style="padding:9px 12px;border-radius:10px;border:1px solid #39ff14;background:rgba(57,255,20,.14);color:#86efac;font:800 12.5px system-ui,sans-serif;cursor:pointer">I Paid · Submit Receipt</button>
                   </div>`
                : `<p style="margin:6px 0;color:#cbd5e1">Real payment checkout (<b>${esc(p.priceLabel)} USD</b>) is handled by the UltimateGames owner. Submit your order request below and once payment is received, an Admin will credit your account.</p>
                   <button type="button" id="ug-submit-order" class="ug-gp-btn" style="margin-top:6px;padding:9px;font-size:13px">Submit ${esc(p.priceLabel)} Order Request</button>`
              }
            </div>
          `;
          const subBtn = document.getElementById('ug-submit-order');
          if (subBtn) subBtn.onclick = async () => {
            const oid = 'ord_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
            await db.doc('store_orders/' + oid).set({
              id: oid, uid, user: state.user, packId: p.id, kind: p.kind,
              gp: p.gp || 0, months: p.months || 0, priceUsd: p.priceUsd,
              priceLabel: p.priceLabel, title: p.title, status: 'pending', t: Date.now()
            }).catch(() => {});
            openGPModal('', `Order #${oid.slice(-6)} submitted for ${p.title} (${p.priceLabel})! It will be credited once payment is verified.`, 'store');
          };
        };
      });

      if (isAdm) {
        const saveLinksBtn = document.getElementById('ug-save-paylinks');
        if (saveLinksBtn) saveLinksBtn.onclick = async () => {
          const next = { t: Date.now(), by: state.user };
          body.querySelectorAll('[data-paylink]').forEach(inp => {
            next[inp.dataset.paylink] = String(inp.value || '').trim();
          });
          await db.doc('store_config/links').set(next).catch(() => {});
          openGPModal('', 'Saved real-money Payment Links!', 'store');
        };
        body.querySelectorAll('[data-ord-ok]').forEach(btn => {
          btn.onclick = async () => {
            const o = pendingOrders.find(x => x.id === btn.dataset.ordOk);
            if (!o) return;
            if (o.kind === 'vip') {
              await adminGrantVipMonths(o.uid, o.user, o.months || 1);
            } else if (o.gp > 0) {
              await adminGrantGP(o.uid, o.user, o.gp, `Store Purchase: ${o.title} (${o.priceLabel})`);
            }
            await db.doc('store_orders/' + o.id).set(Object.assign({}, o, { status: 'fulfilled', fulfilledBy: state.user, t: Date.now() })).catch(() => {});
            openGPModal('', `Fulfilled ${o.title} for @${o.user}!`, 'store');
          };
        });
        body.querySelectorAll('[data-ord-no]').forEach(btn => {
          btn.onclick = async () => {
            const o = pendingOrders.find(x => x.id === btn.dataset.ordNo);
            if (!o) return;
            await db.doc('store_orders/' + o.id).set(Object.assign({}, o, { status: 'declined', declinedBy: state.user, t: Date.now() })).catch(() => {});
            openGPModal('', `Declined order #${o.id.slice(-6)}.`, 'store');
          };
        });
      }
      return;
    }

    let others = [];
    try {
      const [ps, ds] = await Promise.all([
        db.collection('profiles').get(),
        db.collection('deleted').get().catch(() => ({ docs: [] }))
      ]);
      const delMap = new Map((ds.docs || []).map(d => [d.id, (d.data() && d.data().t) || 0]));
      others = dedupeProfiles(ps.docs.map(d => {
        const x = d.data() || {};
        const dt = delMap.get(d.id) || 0;
        if (x.deleted || (dt && dt >= (x.t || 0))) return null;
        return Object.assign({ uid: d.id }, x);
      }).filter(Boolean)).filter(p => p.user && p.uid !== uid && nk(p.user) !== nk(state.user))
        .sort((a, b) => (a.disp || a.user).toLowerCase().localeCompare((b.disp || b.user).toLowerCase()));
    } catch (_) {}

    const hist = getRecentGP(12);
    const optsHtml = others.length
      ? others.map(p => `<option value="${esc(p.uid)}|${esc(p.user)}">${esc(p.disp || p.user)} (@${esc(p.user)})</option>`).join('')
      : '<option value="">No other accounts found</option>';
    const histHtml = hist.length
      ? hist.map(h => `<div class="ug-gp-row"><span style="color:#cbd5e1">${esc(h.reason || 'GamePoints')}</span><b style="color:${h.delta >= 0 ? '#4ade80' : '#f87171'};white-space:nowrap">${h.delta >= 0 ? '+' : ''}${fmtGP(h.delta)} GP</b></div>`).join('')
      : '<div style="font-size:12px;color:#64748b;text-align:center;padding:8px">No GamePoints activity yet.</div>';

    body.innerHTML = `
      <div class="ug-gp-head"><h2>${gpIconHtml(22)}<span>GamePoints</span></h2><button class="ug-gp-x" id="ug-gp-x" type="button">&times;</button></div>
      <div class="ug-gp-bal">
        <b>${gpIconHtml(28)}<span>${fmtGP(bal)} GP</span></b>
        <span>@${esc(state.user)} · ${esc(vipStatusText)}</span>
      </div>
      ${tabsHtml}
      <div style="font-size:12px;color:#94a3b8;line-height:1.45;margin-bottom:10px">
        <strong style="color:#e2e8f0">How to earn:</strong> Orb Wars online win (+1) · Chance Lab Godly (+5) · Every 30 games played (+1) · Your Grid Runner / BeatBash level plays: 100 (+1), 500 (+5), 1,000 (+5), 5,000 (+10), 10,000 (+30).
      </div>
      <label class="ug-gp-lbl" for="ug-gp-to">Send GamePoints to Account</label>
      <select class="ug-gp-sel" id="ug-gp-to">${optsHtml}</select>
      <label class="ug-gp-lbl" for="ug-gp-amt">Amount (GP)</label>
      <input class="ug-gp-in" id="ug-gp-amt" type="number" min="1" step="1" placeholder="Enter amount to send">
      <div class="ug-gp-tax" id="ug-gp-tax">10% transfer tax applies (7.5% to @UltimateGames · 2.5% to @UltimateGames2).</div>
      <div class="ug-gp-err" id="ug-gp-err">${esc(errMsg || '')}</div>
      <div class="ug-gp-ok" id="ug-gp-ok">${esc(okMsg || '')}</div>
      <button class="ug-gp-btn" id="ug-gp-send" type="button"${others.length ? '' : ' disabled'}>Send GamePoints</button>
      <div class="ug-gp-lbl" style="margin-top:14px">Recent Activity</div>
      <div class="ug-gp-hist">${histHtml}</div>
    `;
    document.getElementById('ug-gp-x').onclick = () => modal.classList.remove('open');
    document.getElementById('ug-gpt-store').onclick = () => openGPModal('', '', 'store');
    document.getElementById('ug-gpt-send').onclick = () => openGPModal('', '', 'send');
    const amtEl = document.getElementById('ug-gp-amt');
    const taxEl = document.getElementById('ug-gp-tax');
    const updTax = () => {
      const a = roundGP(amtEl.value);
      if (!a || a <= 0) {
        taxEl.textContent = '10% transfer tax applies (7.5% to @UltimateGames · 2.5% to @UltimateGames2).';
        return;
      }
      const tax = roundGP(a * 0.10);
      const ug2 = roundGP(tax * 0.25);
      const ug1 = Math.max(0, tax - ug2);
      const net = Math.max(0, a - tax);
      taxEl.innerHTML = `Recipient receives <b style="color:#4ade80">${fmtGP(net)} GP</b> · 10% Tax (${fmtGP(tax)} GP): <b>${fmtGP(ug1)} GP</b> → @UltimateGames · <b>${fmtGP(ug2)} GP</b> → @UltimateGames2`;
    };
    amtEl.oninput = updTax;
    document.getElementById('ug-gp-send').onclick = async () => {
      const sel = (document.getElementById('ug-gp-to').value || '').split('|');
      const res = await sendGP(sel[0] || '', sel[1] || '', amtEl.value);
      if (res.err) openGPModal(res.err, '', 'send');
      else openGPModal('', `Sent ${fmtGP(res.net)} GP! (Tax: ${fmtGP(res.ug1Share)} GP → @UltimateGames, ${fmtGP(res.ug2Share)} GP → @UltimateGames2)`, 'send');
    };
  }

  function onGPChange(fn) {
    gpListeners.add(fn);
    if (db) { watchGP(); try { fn(getGP()); } catch (_) {} }
    else init().then(() => { watchGP(); try { fn(getGP()); } catch (_) {} });
    return () => gpListeners.delete(fn);
  }

  // ---- Private Message (DM) Notifications (excludes Global Chat & Global Announcements) ----
  let dmWatched = false;
  let dmWatchStartedAt = 0;
  let dmFirstSnap = true;
  const seenDmPaths = new Set();
  let dmNotifTimer = null;
  let dmPermWired = false;

  function wireBrowserNotifPermission() {
    if (dmPermWired || typeof window === 'undefined' || typeof Notification === 'undefined') return;
    dmPermWired = true;
    const ask = () => {
      try {
        if (Notification.permission === 'default') Notification.requestPermission().catch(() => {});
      } catch (_) {}
      window.removeEventListener('pointerdown', ask);
      window.removeEventListener('keydown', ask);
    };
    if (Notification.permission === 'default') {
      window.addEventListener('pointerdown', ask, { once: true, passive: true });
      window.addEventListener('keydown', ask, { once: true, passive: true });
    }
  }

  function playDmChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      const now = ac.currentTime;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      g.connect(ac.destination);
      const o1 = ac.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(660, now);
      o1.frequency.setValueAtTime(880, now + 0.09);
      o1.connect(g);
      o1.start(now);
      o1.stop(now + 0.44);
      setTimeout(() => { try { ac.close(); } catch (_) {} }, 600);
    } catch (_) {}
  }

  function ensureDmNotifUI() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (!document.getElementById('ug-dm-notif-css')) {
      const st = document.createElement('style');
      st.id = 'ug-dm-notif-css';
      st.textContent = `
        #ug-dm-notif{
          position:fixed;top:calc(env(safe-area-inset-top, 0px) + 56px);right:12px;z-index:2147483646;
          width:min(340px, calc(100vw - 24px));
          padding:12px 14px;border-radius:16px;
          background:linear-gradient(135deg, rgba(10,18,36,.97), rgba(14,26,52,.96));
          border:1.5px solid rgba(56,189,248,.65);
          box-shadow:0 12px 34px rgba(0,0,0,.62), 0 0 22px rgba(56,189,248,.22);
          color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
          cursor:pointer;display:none;
          backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
          transition:transform .2s ease, opacity .2s ease;
        }
        #ug-dm-notif.show{display:block;animation:ugDmPop .22s ease-out}
        @keyframes ugDmPop{from{opacity:0;transform:translateY(-10px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
        .ug-dm-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
        .ug-dm-app{font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#38bdf8}
        .ug-dm-x{all:unset;cursor:pointer;color:#94a3b8;font-size:16px;line-height:1;padding:0 4px;border-radius:6px}
        .ug-dm-x:hover{color:#fff;background:rgba(255,255,255,.12)}
        .ug-dm-who{font-size:14px;font-weight:800;color:#fff;margin-bottom:3px;display:flex;align-items:center;gap:4px}
        .ug-dm-msg{font-size:13.5px;color:#e2e8f0;line-height:1.38;word-break:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    let box = document.getElementById('ug-dm-notif');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ug-dm-notif';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    return box;
  }

  function showDmNotification(senderUid, senderName, text, badges, senderAvatar) {
    const cleanName = String(senderName || 'Player').trim() || 'Player';
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const targetUrl = './chat.html?dm=' + encodeURIComponent(senderUid || '') + '&name=' + encodeURIComponent(cleanName);

    playDmChime();

    // Browser / OS Notification ("UltimateGames" -> sender & message)
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const opts = {
          body: cleanName + ': ' + cleanText,
          tag: 'ug-dm-' + (senderUid || cleanName)
        };
        if (isSafeAvatar(senderAvatar)) opts.icon = senderAvatar;
        const n = new Notification('UltimateGames', opts);
        n.onclick = () => {
          try { window.focus(); } catch (_) {}
          window.location.href = targetUrl;
          n.close();
        };
      }
    } catch (_) {}

    // Always show sleek in-app notification too
    const box = ensureDmNotifUI();
    if (!box) return;
    const bHtml = badges ? badgeHtml(badges.v, badges.vip, badges.adm) : '';
    const avHtml = avatarHtml(senderAvatar, cleanName, 24);
    box.innerHTML = `
      <div class="ug-dm-top">
        <span class="ug-dm-app">UltimateGames</span>
        <button type="button" class="ug-dm-x" aria-label="Dismiss">&times;</button>
      </div>
      <div class="ug-dm-who">${bHtml}${avHtml}<span>${esc(cleanName)}</span></div>
      <div class="ug-dm-msg">${esc(cleanText)}</div>
    `;
    box.onclick = (e) => {
      if (e.target && e.target.closest && e.target.closest('.ug-dm-x')) {
        box.classList.remove('show');
        return;
      }
      window.location.href = targetUrl;
    };
    box.classList.add('show');
    clearTimeout(dmNotifTimer);
    dmNotifTimer = setTimeout(() => box.classList.remove('show'), 7000);
  }

  function watchDirectMessages() {
    if (!db || !db.onPrefix || dmWatched) return;
    dmWatched = true;
    dmWatchStartedAt = Date.now();
    dmFirstSnap = true;
    wireBrowserNotifPermission();
    try {
      db.onPrefix('dms/', docs => {
        if (dmFirstSnap) {
          docs.forEach(d => seenDmPaths.add(d.path));
          dmFirstSnap = false;
          return;
        }
        const myUid = uid || state.uid || '';
        const myKey = nk(state.user || '');
        for (const d of docs) {
          if (!d || !d.path || seenDmPaths.has(d.path)) continue;
          seenDmPaths.add(d.path);
          // Only match private DM message docs: dms/<cid>/msgs/<msgId>
          const parts = d.path.split('/');
          if (parts.length !== 4 || parts[0] !== 'dms' || parts[2] !== 'msgs') continue;
          const cid = parts[1];
          const msg = d.data;
          if (!msg || !msg.text) continue;
          if (!state.user || !myUid) continue;
          // Must belong to a conversation involving the signed-in user
          if (!(cid.startsWith(myUid + '_') || cid.endsWith('_' + myUid))) continue;
          // Never notify for messages sent by yourself
          if (msg.from === myUid || (msg.fromUser && nk(msg.fromUser) === myKey)) continue;
          // Only notify for live messages received after page load (allow 15s clock skew)
          if ((msg.t || 0) < dmWatchStartedAt - 15000) continue;

          const fromUid = msg.from || '';
          const badges = { v: !!msg.fromVer, vip: !!msg.fromVip, adm: !!msg.fromAdm };
          const directName = msg.fromName || msg.fromUser || '';
          if (fromUid) {
            db.doc('profiles/' + fromUid).get().then(ps => {
              const pd = ps && ps.exists ? ps.data() : null;
              const nm = directName || (pd && (pd.disp || pd.user)) || 'Player';
              const b2 = pd ? { v: !!pd.verified, vip: !!pd.vip, adm: isAdminAccount(pd) } : badges;
              showDmNotification(fromUid, nm, msg.text, b2, pd && pd.avatar);
            }).catch(() => showDmNotification(fromUid, directName || 'Player', msg.text, badges, ''));
          } else {
            showDmNotification('', directName || 'Player', msg.text, badges, '');
          }
        }
      });
    } catch (_) {}
  }

  // ---- Follow System (ug_follows + ug_added_followers) ----
  let followDocs = [];
  let addedFollowerDocs = [];
  let followsWatched = false;
  const followListeners = new Set();

  function notifyFollows() {
    followListeners.forEach(fn => { try { fn(); } catch (_) {} });
  }

  function watchFollows() {
    if (!db || followsWatched) return;
    followsWatched = true;
    try {
      db.collection('ug_follows').onSnapshot(snap => {
        followDocs = snap.docs.map(d => d.data()).filter(x => x && !x._deleted && x.followerUid && x.targetUid);
        notifyFollows();
      }, () => {});
    } catch (_) {}
    try {
      db.collection('ug_added_followers').onSnapshot(snap => {
        addedFollowerDocs = snap.docs.map(d => d.data()).filter(x => x && !x._deleted && (x.targetUid || x.targetUser));
        notifyFollows();
      }, () => {});
    } catch (_) {}
  }

  function isFollowing(targetUid, targetUser) {
    if (!state.user || !uid) return false;
    const tKey = targetUser ? nk(targetUser) : '';
    return followDocs.some(f => f.followerUid === uid && ((targetUid && f.targetUid === targetUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)));
  }

  function getRealFollowerCount(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    const seen = new Set();
    for (const f of followDocs) {
      if ((targetUid && f.targetUid === targetUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)) {
        seen.add(f.followerUid);
      }
    }
    return seen.size;
  }

  function getAddedFollowerCount(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    let best = 0;
    for (const a of addedFollowerDocs) {
      if ((targetUid && a.targetUid === targetUid) || (tKey && a.targetUser && nk(a.targetUser) === tKey)) {
        const c = Math.max(0, Math.round(+a.count || 0));
        if (c > best) best = c;
      }
    }
    return best;
  }

  function getFollowerCount(targetUid, targetUser) {
    return getRealFollowerCount(targetUid, targetUser) + getAddedFollowerCount(targetUid, targetUser);
  }

  function getFollowingCount(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    const seen = new Set();
    for (const f of followDocs) {
      if ((targetUid && f.followerUid === targetUid) || (tKey && f.followerUser && nk(f.followerUser) === tKey)) {
        seen.add(f.targetUid);
      }
    }
    return seen.size;
  }

  async function adminAddFollowers(targetUid, targetUser, delta) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const amt = Math.round(+delta || 0);
    if (!amt) return { err: 'Enter a non-zero number of followers to add or remove.' };
    const tUid = targetUid || '';
    const tUser = targetUser || '';
    const tKey = tUser ? nk(tUser) : '';
    if (!tUid && !tKey) return { err: 'Invalid target account.' };
    const existing = addedFollowerDocs.find(a =>
      (tUid && a.targetUid === tUid) || (tKey && a.targetUser && nk(a.targetUser) === tKey)
    );
    const cur = existing ? Math.max(0, Math.round(+existing.count || 0)) : 0;
    // Clamp at 0 so removing added followers can never remove real followers
    const nextCount = Math.max(0, cur + amt);
    const id = (existing && existing.id) || tUid || ('u_' + tKey);
    const doc = {
      id,
      targetUid: tUid || (existing && existing.targetUid) || id,
      targetUser: tUser || (existing && existing.targetUser) || '',
      count: nextCount,
      updatedBy: state.user,
      t: Date.now()
    };
    addedFollowerDocs = [...addedFollowerDocs.filter(a => a.id !== id && !((tUid && a.targetUid === tUid) || (tKey && a.targetUser && nk(a.targetUser) === tKey))), doc];
    notifyFollows();
    await db.doc('ug_added_followers/' + id).set(doc).catch(() => {});
    return { ok: true, added: nextCount, total: getFollowerCount(doc.targetUid, doc.targetUser) };
  }

  async function toggleFollow(targetUid, targetUser) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to follow creators.' };
    if (state.banned) return { err: 'Banned accounts cannot follow.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const tUid = targetUid || '';
    const tUser = targetUser || '';
    const tKey = nk(tUser);
    if ((tUid && tUid === uid) || (tKey && tKey === nk(state.user))) return { err: 'You cannot follow yourself.' };
    const existing = followDocs.find(f => f.followerUid === uid && ((tUid && f.targetUid === tUid) || (tKey && f.targetUser && nk(f.targetUser) === tKey)));
    if (existing) {
      const id = existing.id || (uid + '__' + existing.targetUid);
      followDocs = followDocs.filter(f => f !== existing);
      notifyFollows();
      await db.doc('ug_follows/' + id).delete().catch(() => {});
      return { ok: true, following: false };
    }
    const useTargetUid = tUid || ('u_' + tKey);
    const id = uid + '__' + useTargetUid;
    const doc = { id, followerUid: uid, followerUser: state.user, targetUid: useTargetUid, targetUser: tUser, t: Date.now() };
    followDocs = [...followDocs.filter(f => f.id !== id), doc];
    notifyFollows();
    await db.doc('ug_follows/' + id).set(doc).catch(() => {});
    return { ok: true, following: true };
  }

  function onFollowsChange(fn) {
    followListeners.add(fn);
    if (db) { watchFollows(); try { fn(); } catch (_) {} }
    else init().then(() => { watchFollows(); try { fn(); } catch (_) {} });
    return () => followListeners.delete(fn);
  }

  // ---- User-Made Games (user_games) & Like/Dislike Votes (ug_votes) ----
  let userGameDocs = [];
  let userVoteDocs = [];
  let userGamesWatched = false;
  const userGameListeners = new Set();

  function notifyUserGames() {
    userGameListeners.forEach(fn => { try { fn(getUserGames()); } catch (_) {} });
  }

  let builtinCheckersSeeded = false;
  let purgedAntigravityAcct = false;
  function purgeAntigravityAccount() {
    if (purgedAntigravityAcct || !db) return;
    purgedAntigravityAcct = true;
    const now = Date.now();
    const delRec = { _deleted: true, deleted: true, status: 'deleted', t: now };
    (async () => {
      try {
        const ns = await db.doc('names/antigravity').get();
        const nData = ns && ns.exists ? ns.data() : null;
        if (nData && !nData._deleted) {
          if (nData.uid) {
            await db.doc('profiles/' + nData.uid).delete().catch(() => {});
            await db.doc('online/' + nData.uid).delete().catch(() => {});
          }
          await db.doc('names/antigravity').delete().catch(() => {});
        }
        const ps = await db.collection('profiles').get();
        if (ps && ps.docs) {
          for (const d of ps.docs) {
            const p = d.data();
            if (p && (nk(p.user) === 'antigravity' || nk(p.disp) === 'antigravity' || d.id === 'u_antigravity')) {
              await db.doc('profiles/' + d.id).delete().catch(() => {});
              await db.doc('online/' + d.id).delete().catch(() => {});
            }
          }
        }
        await db.doc('profiles/u_antigravity').delete().catch(() => {});
        await db.doc('online/u_antigravity').delete().catch(() => {});
      } catch (_) {}
      void delRec;
    })();
  }

  let loopRushUpgraded = false;
  function maybeUpgradeLoopRush(allDocs) {
    if (loopRushUpgraded || !db) return;
    const LR_SEED_VER = 2;
    const lr = allDocs.find(x => x && !x._deleted && x.status !== 'deleted' && (x.id === 'ug_my6j7r0r_rzwt' || String(x.name || '').trim().toLowerCase() === 'loop rush'));
    if (!lr) return;
    if ((lr.seedVer || 0) >= LR_SEED_VER) { loopRushUpgraded = true; return; }
    loopRushUpgraded = true;
    fetch('./loop-rush-user-game.html?v=20270101h')
      .then(r => r.ok ? r.text() : '')
      .then(html => {
        if (!html || html.length < 200 || !db) return;
        const nextT = Math.max(Date.now(), (lr.t || 0) + 1);
        const doc = Object.assign({}, lr, { html, seedVer: LR_SEED_VER, updatedAt: nextT, t: nextT });
        db.doc('user_games/' + lr.id).set(doc).catch(() => {});
      })
      .catch(() => { loopRushUpgraded = false; });
  }

  function maybeSeedBuiltinUserGames(allDocs) {
    purgeAntigravityAccount();
    maybeUpgradeLoopRush(allDocs);
    if (builtinCheckersSeeded || !db) return;
    const CHK_SEED_VER = 4;
    const existing = allDocs.find(x => x && x.id === 'ug_checkers_v1');
    const isOldAuthor = existing && nk(existing.authorUser) === 'antigravity';
    if (existing && (existing._deleted || existing.status === 'deleted' || (!isOldAuthor && (existing.seedVer || 0) >= CHK_SEED_VER))) {
      builtinCheckersSeeded = true;
      return;
    }
    builtinCheckersSeeded = true;
    Promise.all([
      fetch('./checkers-user-game.html?v=20270101h').then(r => r.ok ? r.text() : '').catch(() => ''),
      db.doc('names/ultimategames').get().then(s => (s && s.exists && s.data() && s.data().uid) || '').catch(() => '')
    ]).then(([html, ugUid]) => {
      if (!html || html.length < 200 || !db) return;
      const authorUid = ugUid || 'u_ultimategames';
      const nextT = Math.max(Date.now(), (existing && existing.t ? existing.t + 1 : 0));
      const base = existing ? Object.assign({}, existing) : {
        id: 'ug_checkers_v1',
        name: 'Checkers',
        genre: 'Strategy',
        icon: '♟️',
        rating: '',
        ratedBy: '',
        addedLikes: 0,
        addedDislikes: 0,
        createdAt: 1798735000000
      };
      const doc = Object.assign({}, base, {
        html,
        seedVer: CHK_SEED_VER,
        desc: 'Choose both team colors and battle AI (Easy to Extreme), watch AI vs AI battles at 1x–50x speed, or create Public/Private code rooms for live Online Battles!',
        authorUid,
        authorUser: 'UltimateGames',
        authorDisp: 'UltimateGames',
        authorAvatar: '',
        authorVer: true,
        authorVip: true,
        authorAdm: true,
        authorColor: '#00e5ff',
        updatedAt: nextT,
        t: nextT
      });
      db.doc('user_games/ug_checkers_v1').set(doc).catch(() => {});
    }).catch(() => { builtinCheckersSeeded = false; });
  }

  function watchUserGames() {
    if (!db || userGamesWatched) return;
    userGamesWatched = true;
    try {
      db.collection('user_games').onSnapshot(snap => {
        const rawDocs = snap.docs.map(d => d.data()).filter(Boolean);
        maybeSeedBuiltinUserGames(rawDocs);
        userGameDocs = rawDocs
          .filter(x => x && x.id && !x._deleted && x.status !== 'deleted')
          .sort((a, b) => (b.createdAt || b.t || 0) - (a.createdAt || a.t || 0));
        notifyUserGames();
      }, () => {});
    } catch (_) {}
    try {
      db.collection('ug_votes').onSnapshot(snap => {
        userVoteDocs = snap.docs
          .map(d => d.data())
          .filter(x => x && !x._deleted && x.gid && x.uid && (x.v === 1 || x.v === -1));
        notifyUserGames();
      }, () => {});
    } catch (_) {}
  }

  function getUserGames() {
    return userGameDocs.slice();
  }

  function getUserGameById(id) {
    return userGameDocs.find(g => g && g.id === id) || null;
  }

  function getUserGamesByAuthor(targetUid, targetUser) {
    const tKey = targetUser ? nk(targetUser) : '';
    return userGameDocs.filter(g => (targetUid && g.authorUid === targetUid) || (tKey && g.authorUser && nk(g.authorUser) === tKey));
  }

  function getUserGameVoteStats(gid) {
    const g = getUserGameById(gid);
    let realLikes = 0, realDislikes = 0, myVote = 0;
    for (const v of userVoteDocs) {
      if (v.gid !== gid) continue;
      if (v.v === 1) realLikes++;
      else if (v.v === -1) realDislikes++;
      if (uid && v.uid === uid) myVote = v.v;
    }
    const addedLikes = Math.max(0, Math.round(+(g && g.addedLikes) || 0));
    const addedDislikes = Math.max(0, Math.round(+(g && g.addedDislikes) || 0));
    const likes = realLikes + addedLikes;
    const dislikes = realDislikes + addedDislikes;
    const total = likes + dislikes;
    const pct = total > 0 ? Math.round((likes / total) * 100) : null;
    return { likes, dislikes, realLikes, realDislikes, addedLikes, addedDislikes, total, pct, myVote };
  }

  function getGameCreateQuota() {
    const mine = (userGameDocs || []).filter(g => g && !g._deleted && (g.authorUid === uid || (state.user && g.authorUser && nk(g.authorUser) === nk(state.user))));
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const todayCount = mine.filter(g => (Number(g.createdAt) || 0) >= dayAgo).length;
    const vipOrAdm = isVipActive(state) || isAdminAccount(state);
    if (vipOrAdm) {
      return {
        vip: true,
        totalCount: mine.length,
        todayCount,
        dailyLimit: 5,
        dailyLeft: Math.max(0, 5 - todayCount),
        gpCost: 0,
        canCreate: todayCount < 5,
        reason: todayCount >= 5 ? 'VIP daily limit reached (5 new games per day). Try again tomorrow!' : ''
      };
    }
    const freeLeft = Math.max(0, 5 - mine.length);
    const gpCost = mine.length >= 5 ? 10 : 0;
    const bal = getGP();
    return {
      vip: false,
      totalCount: mine.length,
      freeLimit: 5,
      freeLeft,
      todayCount,
      gpCost,
      canCreate: gpCost === 0 || bal >= gpCost,
      reason: (gpCost > 0 && bal < gpCost) ? `You reached the 5 free game limit! Publishing another game costs 10 GP (you have ${fmtGP(bal)} GP), or get VIP for unlimited games (up to 5/day).` : ''
    };
  }

  async function saveUserGame(payload) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to create or edit games.' };
    if (state.banned) return { err: 'Banned accounts cannot publish games.' };
    if (!db) return { err: 'Online connection unavailable.' };
    const name = String((payload && payload.name) || '').trim().slice(0, 42);
    const desc = String((payload && payload.desc) || '').trim().slice(0, 220);
    const html = String((payload && payload.html) || '');
    const icon = String((payload && payload.icon) || '').slice(0, 120000);
    const genre = String((payload && payload.genre) || 'User Game').trim().slice(0, 24) || 'User Game';
    if (name.length < 2) return { err: 'Enter a game name (at least 2 characters).' };
    if (html.trim().length < 10) return { err: 'Paste or write your game HTML/script first.' };
    if (html.length > 450000) return { err: 'HTML file is too large (max ~450 KB).' };
    const now = Date.now();
    const editId = payload && payload.id ? String(payload.id) : '';
    const existing = editId ? getUserGameById(editId) : null;
    if (existing) {
      const isOwner = existing.authorUid === uid || (existing.authorUser && nk(existing.authorUser) === nk(state.user));
      if (!isOwner && !isAdminAccount(state)) return { err: 'Only the creator or an Admin can edit this game.' };
      const updated = Object.assign({}, existing, {
        name, desc, genre, icon: icon || existing.icon || '', html,
        updatedAt: now, t: now
      });
      userGameDocs = userGameDocs.map(x => x.id === existing.id ? updated : x);
      notifyUserGames();
      await db.doc('user_games/' + existing.id).set(updated).catch(() => {});
      return { ok: true, game: updated };
    }
    // Enforce game creation limits: Free = 5 games then 10 GP each; VIP/Admin = unlimited (up to 5/day)
    const quota = getGameCreateQuota();
    if (!quota.canCreate) {
      return { err: quota.reason || 'Cannot create a new game right now.' };
    }
    if (quota.gpCost > 0) {
      const sp = await spendGP(quota.gpCost, 'Create User Game: ' + name);
      if (sp.err) return sp;
    }
    const id = 'ug_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const doc = {
      id, name, desc, genre, icon, html,
      authorUid: uid,
      authorUser: state.user,
      authorDisp: state.disp || state.user,
      authorAvatar: state.avatar || '',
      authorVer: !!state.verified,
      authorVip: isVipActive(state),
      authorAdm: !!isAdminAccount(state),
      authorColor: (isVipActive(state) || isAdminAccount(state)) && isValidHexColor(state.nameColor) ? state.nameColor.trim() : '',
      rating: '',
      ratedBy: '',
      addedLikes: 0,
      addedDislikes: 0,
      createdAt: now,
      updatedAt: now,
      t: now
    };
    userGameDocs = [doc, ...userGameDocs];
    notifyUserGames();
    await db.doc('user_games/' + id).set(doc).catch(() => {});
    return { ok: true, game: doc, gpSpent: quota.gpCost };
  }

  async function deleteUserGame(id) {
    await init();
    if (!state.user || !uid || !db) return { err: 'Sign in first.' };
    const existing = getUserGameById(id);
    if (!existing) return { err: 'Game not found.' };
    const isOwner = existing.authorUid === uid || (existing.authorUser && nk(existing.authorUser) === nk(state.user));
    if (!isOwner && !isAdminAccount(state)) return { err: 'Only the creator or an Admin can delete this game.' };
    const delT = Math.max(Date.now(), (existing.t || 0) + 1);
    userGameDocs = userGameDocs.filter(x => x.id !== id);
    notifyUserGames();
    await db.doc('user_games/' + id).set({ id, status: 'deleted', _deleted: true, deletedBy: state.user, t: delT }).catch(() => {});
    return { ok: true };
  }

  async function voteUserGame(gid, dir) {
    await init();
    if (!state.user || !uid) return { err: 'Sign in first to like or dislike games.' };
    if (state.banned) return { err: 'Banned accounts cannot vote.' };
    if (!db || !gid) return { err: 'Online connection unavailable.' };
    const v = dir >= 0 ? 1 : -1;
    const id = gid + '__' + uid;
    const existing = userVoteDocs.find(x => x.gid === gid && x.uid === uid);
    if (existing && existing.v === v) {
      userVoteDocs = userVoteDocs.filter(x => !(x.gid === gid && x.uid === uid));
      notifyUserGames();
      await db.doc('ug_votes/' + id).delete().catch(() => {});
      return { ok: true, myVote: 0 };
    }
    const doc = { id, gid, uid, v, t: Date.now() };
    userVoteDocs = [...userVoteDocs.filter(x => !(x.gid === gid && x.uid === uid)), doc];
    notifyUserGames();
    await db.doc('ug_votes/' + id).set(doc).catch(() => {});
    return { ok: true, myVote: v };
  }

  async function adminRateUserGame(gid, rating) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const existing = getUserGameById(gid);
    if (!existing) return { err: 'Game not found.' };
    const r = ['featured', 'epic', 'legendary', 'mythic'].includes(rating) ? rating : '';
    const next = Object.assign({}, existing, { rating: r, ratedBy: r ? state.user : '', t: Date.now() });
    userGameDocs = userGameDocs.map(x => x.id === gid ? next : x);
    notifyUserGames();
    await db.doc('user_games/' + gid).set(next).catch(() => {});
    return { ok: true, game: next };
  }

  async function adminAddUserGameVotes(gid, deltaLikes, deltaDislikes) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const existing = getUserGameById(gid);
    if (!existing) return { err: 'Game not found.' };
    const dl = Math.round(+deltaLikes || 0);
    const dd = Math.round(+deltaDislikes || 0);
    if (!dl && !dd) return { err: 'Enter a number of likes or dislikes to add or remove.' };
    const curL = Math.max(0, Math.round(+existing.addedLikes || 0));
    const curD = Math.max(0, Math.round(+existing.addedDislikes || 0));
    // Clamp at 0 so admins can only remove from Added Votes and never remove real player votes
    const nextL = Math.max(0, curL + dl);
    const nextD = Math.max(0, curD + dd);
    const next = Object.assign({}, existing, {
      addedLikes: nextL,
      addedDislikes: nextD,
      t: Date.now()
    });
    userGameDocs = userGameDocs.map(x => x.id === gid ? next : x);
    notifyUserGames();
    await db.doc('user_games/' + gid).set(next).catch(() => {});
    return { ok: true, game: next };
  }

  function onUserGamesChange(fn) {
    userGameListeners.add(fn);
    if (db) { watchUserGames(); try { fn(getUserGames()); } catch (_) {} }
    else init().then(() => { watchUserGames(); try { fn(getUserGames()); } catch (_) {} });
    return () => userGameListeners.delete(fn);
  }

  // ---- Per-Account User-Game Save Persistence (ug_game_saves) ----
  let userGameSaveDocs = {};
  let userGameSavesWatching = false;
  const userGameSaveListeners = new Set();
  const userGameSaveTimers = new Map();

  function saveUidKey() {
    return (state.user && state.uid) ? state.uid : 'guest';
  }
  function saveLocalKey(gid, uidOverride) {
    return 'ug_ugame_save_v2_' + (uidOverride || saveUidKey()) + '_' + String(gid || '');
  }
  function notifyUserGameSaves(gid) {
    userGameSaveListeners.forEach(fn => { try { fn(gid); } catch (_) {} });
  }
  function watchUserGameSaves() {
    if (userGameSavesWatching || !db) return;
    userGameSavesWatching = true;
    try {
      db.collection('ug_game_saves').onSnapshot(snap => {
        const next = {};
        snap.docs.forEach(d => {
          const v = d.data();
          if (v && v.gid && v.uid) next[v.uid + '__' + v.gid] = v;
        });
        userGameSaveDocs = next;
        notifyUserGameSaves('');
      });
    } catch (_) {}
  }
  function normalizeSaveObj(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ls = (raw.ls && typeof raw.ls === 'object') ? raw.ls : {};
    const ss = (raw.ss && typeof raw.ss === 'object') ? raw.ss : {};
    const ck = (raw.ck && typeof raw.ck === 'object') ? raw.ck : {};
    const hash = typeof raw.hash === 'string' ? raw.hash : '';
    const wname = typeof raw.wname === 'string' ? raw.wname : '';
    const t = +raw.t || 0;
    return { ls, ss, ck, hash, wname, t };
  }
  function hasSaveContent(s) {
    if (!s) return false;
    return !!(
      (s.ls && Object.keys(s.ls).length) ||
      (s.ss && Object.keys(s.ss).length) ||
      (s.ck && Object.keys(s.ck).length) ||
      s.hash ||
      s.wname
    );
  }
  function getUserGameSave(gid) {
    const id = String(gid || '');
    if (!id) return { ls: {}, ss: {}, ck: {}, hash: '', wname: '', t: 0, source: 'empty' };
    let localSave = null;
    try {
      const raw = localStorage.getItem(saveLocalKey(id));
      if (raw) localSave = normalizeSaveObj(JSON.parse(raw));
    } catch (_) {}
    // If signed in and no account-scoped local save yet, check guest save so progress before signing in isn't lost
    if (!hasSaveContent(localSave) && state.user && state.uid) {
      try {
        const guestRaw = localStorage.getItem(saveLocalKey(id, 'guest'));
        if (guestRaw) {
          const gNorm = normalizeSaveObj(JSON.parse(guestRaw));
          if (hasSaveContent(gNorm)) localSave = gNorm;
        }
      } catch (_) {}
    }
    // Fallback migration from legacy v1 localStorage-only key
    if (!hasSaveContent(localSave)) {
      try {
        const legacy = localStorage.getItem('ug_ugame_ls_v1_' + id);
        if (legacy) {
          const parsed = JSON.parse(legacy);
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
            localSave = { ls: parsed, ss: {}, ck: {}, hash: '', wname: '', t: 1 };
          }
        }
      } catch (_) {}
    }
    let cloudSave = null;
    if (state.user && state.uid) {
      const doc = userGameSaveDocs[state.uid + '__' + id];
      if (doc && !doc._deleted) cloudSave = normalizeSaveObj(doc);
    }
    if (cloudSave && hasSaveContent(cloudSave) && (!localSave || cloudSave.t > localSave.t)) {
      return Object.assign({}, cloudSave, { source: 'cloud' });
    }
    if (localSave && hasSaveContent(localSave)) return Object.assign({}, localSave, { source: 'local' });
    return { ls: {}, ss: {}, ck: {}, hash: '', wname: '', t: 0, source: 'empty' };
  }
  function saveUserGameProgress(gid, payload, immediate) {
    const id = String(gid || '');
    if (!id || !payload || typeof payload !== 'object') return false;
    const norm = normalizeSaveObj(Object.assign({}, payload, { t: Date.now() }));
    if (!norm) return false;
    let txt = '';
    try {
      txt = JSON.stringify(norm);
    } catch (_) { return false; }
    if (txt.length > 180000) return false;
    // Always write synchronously to localStorage so an instant page refresh never loses progress
    try { localStorage.setItem(saveLocalKey(id), txt); } catch (_) {}
    try {
      const lsTxt = JSON.stringify(norm.ls || {});
      if (lsTxt.length <= 180000) localStorage.setItem('ug_ugame_ls_v1_' + id, lsTxt);
    } catch (_) {}

    if (state.user && state.uid && db) {
      const uid = state.uid;
      const docId = uid + '__' + id;
      const doc = Object.assign({ id: docId, uid, gid: id }, norm);
      userGameSaveDocs[docId] = doc;
      const flush = () => {
        userGameSaveTimers.delete(docId);
        try { db.doc('ug_game_saves/' + docId).set(doc).catch(() => {}); } catch (_) {}
      };
      if (userGameSaveTimers.has(docId)) clearTimeout(userGameSaveTimers.get(docId));
      if (immediate) flush();
      else userGameSaveTimers.set(docId, setTimeout(flush, 600));
    }
    return true;
  }
  async function clearUserGameSave(gid) {
    const id = String(gid || '');
    if (!id) return;
    try { localStorage.removeItem(saveLocalKey(id)); } catch (_) {}
    try { localStorage.removeItem(saveLocalKey(id, 'guest')); } catch (_) {}
    try { localStorage.removeItem('ug_ugame_ls_v1_' + id); } catch (_) {}
    if (state.user && state.uid) {
      const docId = state.uid + '__' + id;
      if (userGameSaveTimers.has(docId)) {
        clearTimeout(userGameSaveTimers.get(docId));
        userGameSaveTimers.delete(docId);
      }
      delete userGameSaveDocs[docId];
      if (db) await db.doc('ug_game_saves/' + docId).delete().catch(() => {});
    }
    notifyUserGameSaves(id);
  }
  function onUserGameSaveChange(fn) {
    userGameSaveListeners.add(fn);
    if (db) watchUserGameSaves();
    else init().then(() => watchUserGameSaves());
    return () => userGameSaveListeners.delete(fn);
  }

  // ---- Global Admin Events Engine (Song up to 10MB, GamePoint Click + Crystal SFX, Fireworks, Disco Lazers) ----
  let adminEventDocs = [];
  let adminEventsWatched = false;
  const previewEventMap = new Map(); // id -> ev
  const runningEvents = new Map();   // id -> { ev, cleanup }
  let fxCanvas = null, fxCtx = null, fxRaf = 0, fxLastTs = 0;
  let fwActiveUntil = 0, fwLastSpawn = 0;
  let lzActiveUntil = 0;
  let faActiveUntil = 0;
  const fwRings = [], fwRockets = [], fwSparks = [], faParticles = [];
  let activeSongAudio = null, activeSongPill = null, activeSongId = '';
  const adminSongCache = new Map(); // songId -> dataUrl
  const adminSongParts = new Map(); // songId -> { total, parts: [], got: 0, evId }
  let adminEvBC = null;
  let crystalAC = null;

  function openSongIDB() {
    return new Promise(resolve => {
      try {
        const req = indexedDB.open('ug_admin_songs_v1', 1);
        req.onupgradeneeded = () => {
          const d = req.result;
          if (!d.objectStoreNames.contains('songs')) d.createObjectStore('songs');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }
  async function saveSongIDB(songId, dataUrl) {
    if (!songId || !dataUrl) return;
    adminSongCache.set(songId, dataUrl);
    const idb = await openSongIDB();
    if (!idb) return;
    try {
      const tx = idb.transaction('songs', 'readwrite');
      tx.objectStore('songs').put(dataUrl, songId);
    } catch (_) {}
  }
  async function loadSongIDB(songId) {
    if (!songId) return '';
    if (adminSongCache.has(songId)) return adminSongCache.get(songId);
    const idb = await openSongIDB();
    if (!idb) return '';
    return new Promise(resolve => {
      try {
        const tx = idb.transaction('songs', 'readonly');
        const r = tx.objectStore('songs').get(songId);
        r.onsuccess = () => {
          const val = r.result || '';
          if (val) adminSongCache.set(songId, val);
          resolve(val);
        };
        r.onerror = () => resolve('');
      } catch (_) { resolve(''); }
    });
  }

  function playCrystalShardSfx(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!crystalAC) crystalAC = new AC();
      if (crystalAC.state === 'suspended') crystalAC.resume().catch(() => {});
      const now = crystalAC.currentTime;
      const playTone = (freq, startOff, dur, peak, type) => {
        const osc = crystalAC.createOscillator();
        const gain = crystalAC.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now + startOff);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + startOff + dur);
        gain.gain.setValueAtTime(0.0001, now + startOff);
        gain.gain.linearRampToValueAtTime(peak, now + startOff + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOff + dur);
        osc.connect(gain);
        gain.connect(crystalAC.destination);
        osc.start(now + startOff);
        osc.stop(now + startOff + dur + 0.02);
      };
      if (kind === 'collect') {
        // Sparkling crystal shard shatter + ascending harmonic chime
        playTone(1318.5, 0.00, 0.22, 0.16, 'triangle');
        playTone(1760.0, 0.035, 0.24, 0.15, 'sine');
        playTone(2093.0, 0.07, 0.28, 0.16, 'triangle');
        playTone(2637.0, 0.105, 0.34, 0.14, 'sine');
        playTone(3520.0, 0.14, 0.38, 0.11, 'sine');
        playTone(4186.0, 0.17, 0.32, 0.07, 'sine');
      } else {
        // Shimmering crystal shard spawn ping
        playTone(1568.0, 0.00, 0.20, 0.12, 'triangle');
        playTone(2349.3, 0.025, 0.24, 0.10, 'sine');
        playTone(3136.0, 0.05, 0.26, 0.08, 'sine');
      }
    } catch (_) {}
  }

  function currentPageFile() {
    const p = (typeof location !== 'undefined' && location.pathname) ? location.pathname.split('/').pop().toLowerCase() : '';
    return p || 'index.html';
  }

  function matchesEventTarget(ev) {
    if (!ev) return false;
    if (ev._preview) return true;
    const page = currentPageFile();
    const tt = ev.targetType || 'all';
    if (tt === 'all') return true;
    if (tt === 'page') {
      const want = String(ev.targetPage || '').toLowerCase().trim();
      return !!want && (page === want || (want === 'index.html' && page === ''));
    }
    if (tt === 'user') {
      const want = String(ev.targetUser || '').trim();
      const wantName = String(ev.targetUserName || '').trim();
      if ((!want && !wantName) || !state.user) return false;
      return (want && (want === uid || nk(want) === nk(state.user))) || (wantName && nk(wantName) === nk(state.user));
    }
    return false;
  }

  function ensureFxCanvas() {
    if (fxCanvas && fxCanvas.isConnected) return fxCanvas;
    fxCanvas = document.createElement('canvas');
    fxCanvas.id = 'ug-admin-event-fx';
    fxCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483640;display:block;';
    (document.body || document.documentElement).appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext('2d');
    const resize = () => {
      if (!fxCanvas) return;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      fxCanvas.width = Math.floor(window.innerWidth * dpr);
      fxCanvas.height = Math.floor(window.innerHeight * dpr);
      if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    return fxCanvas;
  }

  function spawnAdminFirework(W, H) {
    fwRockets.push({
      x: W * (0.08 + Math.random() * 0.84),
      y: H + 10,
      vx: (Math.random() - 0.5) * 140,
      vy: -(520 + Math.random() * 240),
      ty: H * (0.1 + Math.random() * 0.45),
      hue: Math.random() * 360,
      trail: []
    });
  }

  function burstAdminFirework(x, y, hue) {
    const n = 46 + Math.floor(Math.random() * 26);
    const multi = Math.random() < 0.55;
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * 6.283 + (Math.random() - 0.5) * 0.14;
      const sp = 90 + Math.random() * 290;
      fwSparks.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        dec: 0.55 + Math.random() * 0.45,
        hue: multi ? (hue + k * 11) % 360 : (hue + (Math.random() - 0.5) * 28 + 360) % 360,
        r: 1.8 + Math.random() * 2.4
      });
    }
    fwRings.push({ x, y, r: 10, mr: 150 + Math.random() * 80, life: 1, hue, w: 3 });
  }

  function stepEventFx(ts) {
    const nowMs = Date.now();
    const fwOn = fwActiveUntil > nowMs;
    const lzOn = lzActiveUntil > nowMs;
    const faOn = faActiveUntil > nowMs;
    const hasParticles = fwRings.length || fwRockets.length || fwSparks.length || faParticles.length;
    if (!fwOn && !lzOn && !faOn && !hasParticles) {
      if (fxCtx && fxCanvas) fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (fxCanvas && fxCanvas.parentNode) fxCanvas.parentNode.removeChild(fxCanvas);
      fxCanvas = null; fxCtx = null; fxRaf = 0;
      return;
    }
    fxRaf = requestAnimationFrame(stepEventFx);
    const dt = Math.min(0.05, fxLastTs ? (ts - fxLastTs) / 1000 : 0.016);
    fxLastTs = ts;
    const tSec = ts * 0.001;
    const W = window.innerWidth || 1280;
    const H = window.innerHeight || 800;
    if (!fxCtx) return;

    fxCtx.clearRect(0, 0, W, H);

    // 0. Glowing Animated Screen-Edge Fire Aura (UltimateGames Neon Green + Light Blue around all 4 borders)
    if (faOn || faParticles.length) {
      if (faOn) {
        const pulse = 0.74 + 0.26 * Math.sin(tSec * 4.2);
        const mix = 0.5 + 0.5 * Math.sin(tSec * 1.45); // smooth neon green <-> light blue wave
        const depth = Math.min(138, Math.max(62, Math.min(W, H) * 0.135)) * (0.88 + 0.12 * pulse);
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'lighter';
        const cA = mix > 0.5 ? [57, 255, 20] : [0, 229, 255];   // neon green <-> light blue
        const cB = mix > 0.5 ? [0, 229, 255] : [57, 255, 20];
        const drawEdgeGlow = (x0, y0, x1, y1, rx, ry, rw, rh, flip) => {
          const c1 = flip ? cB : cA;
          const c2 = flip ? cA : cB;
          const g = fxCtx.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, `rgba(210, 255, 245, ${(0.48 * pulse).toFixed(3)})`);
          g.addColorStop(0.24, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, ${(0.46 * pulse).toFixed(3)})`);
          g.addColorStop(0.62, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${(0.22 * pulse).toFixed(3)})`);
          g.addColorStop(1, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, 0)`);
          fxCtx.fillStyle = g;
          fxCtx.fillRect(rx, ry, rw, rh);
        };
        drawEdgeGlow(0, H, 0, H - depth * 1.25, 0, H - depth * 1.25, W, depth * 1.25, false); // Bottom
        drawEdgeGlow(0, 0, 0, depth, 0, 0, W, depth, true);                                   // Top
        drawEdgeGlow(0, 0, depth, 0, 0, 0, depth, H, false);                                  // Left
        drawEdgeGlow(W, 0, W - depth, 0, W - depth, 0, depth, H, true);                       // Right
        fxCtx.restore();

        // Spawn fresh neon green & light blue flame tongues & embers around all 4 screen borders
        const spawnCount = 11;
        for (let i = 0; i < spawnCount && faParticles.length < 190; i++) {
          const side = Math.floor(Math.random() * 4);
          let x = 0, y = 0, vx = 0, vy = 0;
          if (side === 0) { // bottom
            x = Math.random() * W; y = H + 6;
            vx = (Math.random() - 0.5) * 45; vy = -(70 + Math.random() * 145);
          } else if (side === 1) { // top
            x = Math.random() * W; y = -6;
            vx = (Math.random() - 0.5) * 45; vy = 45 + Math.random() * 95;
          } else if (side === 2) { // left
            x = -6; y = Math.random() * H;
            vx = 55 + Math.random() * 105; vy = -(35 + Math.random() * 80);
          } else { // right
            x = W + 6; y = Math.random() * H;
            vx = -(55 + Math.random() * 105); vy = -(35 + Math.random() * 80);
          }
          const isSpark = Math.random() < 0.28;
          faParticles.push({
            x, y, vx, vy,
            r: isSpark ? (2 + Math.random() * 2.6) : (10 + Math.random() * 18),
            life: 1,
            dec: isSpark ? (0.85 + Math.random() * 0.7) : (1.05 + Math.random() * 0.8),
            spark: isSpark,
            green: Math.random() < 0.52,
            sway: Math.random() * 6.28
          });
        }
      }
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      for (let i = faParticles.length - 1; i >= 0; i--) {
        const p = faParticles[i];
        p.x += (p.vx + Math.sin(tSec * 7 + p.sway) * 26) * dt;
        p.y += p.vy * dt;
        p.life -= p.dec * dt;
        if (p.life <= 0) { faParticles.splice(i, 1); continue; }
        const rad = Math.max(1, p.r * (p.spark ? p.life : (0.35 + 0.65 * p.life)));
        const g = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        if (p.spark) {
          g.addColorStop(0, `rgba(235,255,250,${p.life.toFixed(3)})`);
          g.addColorStop(0.5, p.green
            ? `rgba(57,255,20,${(p.life * 0.88).toFixed(3)})`
            : `rgba(56,232,255,${(p.life * 0.88).toFixed(3)})`);
          g.addColorStop(1, p.green ? 'rgba(0,229,255,0)' : 'rgba(57,255,20,0)');
        } else {
          g.addColorStop(0, `rgba(220,255,248,${(p.life * 0.74).toFixed(3)})`);
          g.addColorStop(0.42, p.green
            ? `rgba(57,255,20,${(p.life * 0.56).toFixed(3)})`
            : `rgba(0,229,255,${(p.life * 0.56).toFixed(3)})`);
          g.addColorStop(1, p.green ? 'rgba(0,229,255,0)' : 'rgba(57,255,20,0)');
        }
        fxCtx.fillStyle = g;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, rad, 0, 6.283);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // 1. Moving & Rotating Disco Lazers
    if (lzOn) {
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';
      const beamColors = ['#00e5ff', '#ff0080', '#39ff14', '#a855f7', '#ffd400', '#38bdf8', '#fb7185', '#00ffc8'];
      const emitters = [
        [0, 0], [W, 0], [W * 0.5, 0], [0, H * 0.45], [W, H * 0.45],
        [W * 0.25, 0], [W * 0.75, 0], [0, H], [W, H]
      ];
      const diag = Math.hypot(W, H) * 1.15;
      for (let i = 0; i < emitters.length; i++) {
        const [ex, ey] = emitters[i];
        const baseAng = Math.atan2(H * 0.5 - ey, W * 0.5 - ex);
        const sweep = Math.sin(tSec * (1.25 + (i % 4) * 0.42) + i * 1.35) * 0.78
                    + Math.cos(tSec * (0.7 + (i % 3) * 0.31) + i * 2.1) * 0.28;
        const ang = baseAng + sweep;
        const tx = ex + Math.cos(ang) * diag;
        const ty = ey + Math.sin(ang) * diag;
        const col = beamColors[(i + Math.floor(tSec * 0.8)) % beamColors.length];
        const pulse = 0.55 + 0.45 * Math.sin(tSec * 5.2 + i * 1.7);

        // Soft outer laser cone
        const coneW = 24 + 14 * pulse;
        const nx = -Math.sin(ang) * coneW, ny = Math.cos(ang) * coneW;
        const grad = fxCtx.createLinearGradient(ex, ey, tx, ty);
        grad.addColorStop(0, col);
        grad.addColorStop(0.65, col + '55');
        grad.addColorStop(1, col + '00');
        fxCtx.fillStyle = grad;
        fxCtx.globalAlpha = 0.22 * pulse;
        fxCtx.beginPath();
        fxCtx.moveTo(ex, ey);
        fxCtx.lineTo(tx + nx, ty + ny);
        fxCtx.lineTo(tx - nx, ty - ny);
        fxCtx.closePath();
        fxCtx.fill();

        // Crisp glowing laser core
        fxCtx.globalAlpha = 0.78 * pulse;
        fxCtx.strokeStyle = col;
        fxCtx.shadowColor = col;
        fxCtx.shadowBlur = 18;
        fxCtx.lineWidth = 3.2;
        fxCtx.beginPath();
        fxCtx.moveTo(ex, ey);
        fxCtx.lineTo(tx, ty);
        fxCtx.stroke();

        // White-hot center line
        fxCtx.globalAlpha = 0.65 * pulse;
        fxCtx.strokeStyle = '#ffffff';
        fxCtx.shadowBlur = 6;
        fxCtx.lineWidth = 1.1;
        fxCtx.beginPath();
        fxCtx.moveTo(ex, ey);
        fxCtx.lineTo(tx, ty);
        fxCtx.stroke();

        // Emitter flare
        fxCtx.globalAlpha = 0.9;
        fxCtx.fillStyle = '#ffffff';
        fxCtx.shadowColor = col;
        fxCtx.shadowBlur = 20;
        fxCtx.beginPath();
        fxCtx.arc(ex, ey, 5.5, 0, 6.283);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // 2. Chance Lab Style Fireworks
    if (fwOn && nowMs - fwLastSpawn > 240) {
      fwLastSpawn = nowMs;
      spawnAdminFirework(W, H);
    }
    for (let i = fwRings.length - 1; i >= 0; i--) {
      const r = fwRings[i];
      r.life -= dt * 1.35;
      r.r += (r.mr - r.r) * dt * 5.5;
      if (r.life <= 0) { fwRings.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.strokeStyle = `hsla(${r.hue},100%,68%,${(r.life * 0.75).toFixed(3)})`;
      fxCtx.shadowColor = `hsl(${r.hue},100%,60%)`;
      fxCtx.shadowBlur = 16;
      fxCtx.lineWidth = r.w * r.life;
      fxCtx.beginPath();
      fxCtx.arc(r.x, r.y, r.r, 0, 6.283);
      fxCtx.stroke();
      fxCtx.restore();
    }
    for (let i = fwRockets.length - 1; i >= 0; i--) {
      const rk = fwRockets[i];
      rk.trail.push([rk.x, rk.y]);
      if (rk.trail.length > 10) rk.trail.shift();
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;
      rk.vy += 260 * dt;
      fxCtx.save();
      fxCtx.strokeStyle = `hsla(${rk.hue},100%,72%,0.85)`;
      fxCtx.lineWidth = 3;
      fxCtx.lineCap = 'round';
      fxCtx.beginPath();
      rk.trail.forEach(([tx, ty], idx) => { idx ? fxCtx.lineTo(tx, ty) : fxCtx.moveTo(tx, ty); });
      fxCtx.lineTo(rk.x, rk.y);
      fxCtx.stroke();
      fxCtx.fillStyle = '#fff';
      fxCtx.beginPath();
      fxCtx.arc(rk.x, rk.y, 3.5, 0, 6.283);
      fxCtx.fill();
      fxCtx.restore();
      if (rk.y <= rk.ty || rk.vy >= -40) {
        burstAdminFirework(rk.x, rk.y, rk.hue);
        fwRockets.splice(i, 1);
      }
    }
    for (let i = fwSparks.length - 1; i >= 0; i--) {
      const sp = fwSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.985;
      sp.vy = sp.vy * 0.985 + 210 * dt;
      sp.life -= sp.dec * dt;
      if (sp.life <= 0) { fwSparks.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.fillStyle = `hsla(${sp.hue},100%,68%,${sp.life.toFixed(3)})`;
      fxCtx.shadowColor = `hsl(${sp.hue},100%,60%)`;
      fxCtx.shadowBlur = 10;
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, sp.r * sp.life, 0, 6.283);
      fxCtx.fill();
      fxCtx.restore();
    }
  }

  function ensureFxLoop() {
    ensureFxCanvas();
    if (!fxRaf) {
      fxLastTs = 0;
      fxRaf = requestAnimationFrame(stepEventFx);
    }
  }

  function stopSongPlayer() {
    if (activeSongAudio) {
      try { activeSongAudio.pause(); activeSongAudio.src = ''; } catch (_) {}
      activeSongAudio = null;
    }
    if (activeSongPill && activeSongPill.parentNode) {
      activeSongPill.parentNode.removeChild(activeSongPill);
    }
    activeSongPill = null;
    activeSongId = '';
  }

  // Global shared AudioContext unlocked on the player's first tap/click/key anywhere on UltimateGames
  let ugSharedAC = null;
  let pendingUnlockCallbacks = [];
  function getUnlockedAudioCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ugSharedAC) ugSharedAC = new AC();
      if (ugSharedAC.state === 'suspended') ugSharedAC.resume().catch(() => {});
      return ugSharedAC;
    } catch (_) { return null; }
  }
  if (typeof window !== 'undefined' && !window._ugAudioUnlockBound) {
    window._ugAudioUnlockBound = true;
    const onGesture = () => {
      const ac = getUnlockedAudioCtx();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      if (pendingUnlockCallbacks.length) {
        const list = pendingUnlockCallbacks.splice(0, pendingUnlockCallbacks.length);
        list.forEach(fn => { try { fn(); } catch (_) {} });
      }
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('touchstart', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
  }

  function streamSongChunks(songId, evId, dataUrl, onlyIndices) {
    if (!songId || !dataUrl) return;
    const CHUNK = 10240; // 10 KB safe WebRTC DataChannel chunk size
    const total = Math.ceil(dataUrl.length / CHUNK);
    const queue = Array.isArray(onlyIndices) && onlyIndices.length
      ? onlyIndices.filter(i => i >= 0 && i < total)
      : Array.from({ length: total }, (_, i) => i);
    let pos = 0;
    const sendNext = () => {
      if (pos >= queue.length) return;
      const idx = queue[pos++];
      const part = dataUrl.slice(idx * CHUNK, (idx + 1) * CHUNK);
      try {
        if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
          AGOrbNet.broadcastTransient('admin_song_chunk', { songId, evId, idx, total, data: part });
        }
      } catch (_) {}
      if (pos < queue.length) setTimeout(sendNext, 24);
    };
    sendNext();
  }

  // ---- Shared Custom Level Audio / Video Extractor, Compressor & Per-Level Downloader ----
  function encodeMonoWav8(samples, sampleRate) {
    const len = samples.length;
    const buf = new ArrayBuffer(44 + len);
    const v = new DataView(buf);
    const ws = (off, str) => { for (let i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i)); };
    ws(0, 'RIFF');
    v.setUint32(4, 36 + len, true);
    ws(8, 'WAVE');
    ws(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 1, true); // mono
    v.setUint32(24, sampleRate, true);
    v.setUint32(28, sampleRate, true);
    v.setUint16(32, 1, true);
    v.setUint16(34, 8, true); // 8-bit unsigned PCM (half the size of 16-bit!)
    ws(36, 'data');
    v.setUint32(40, len, true);
    for (let i = 0; i < len; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      v.setUint8(44 + i, Math.round((s * 0.5 + 0.5) * 255));
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(new Error('Could not read audio data'));
      r.readAsDataURL(blob);
    });
  }

  function probeAudioDuration(url) {
    return new Promise((resolve) => {
      try {
        const a = new Audio();
        a.preload = 'metadata';
        let done = false;
        const fin = (d) => { if (done) return; done = true; resolve(isFinite(d) && d > 0 ? d : 60); };
        a.onloadedmetadata = () => fin(a.duration);
        a.onerror = () => fin(60);
        setTimeout(() => fin(60), 4000);
        a.src = url;
      } catch (_) { resolve(60); }
    });
  }

  async function extractAndCompressAudio(file, maxMb) {
    if (!file) throw new Error('No file selected.');
    const MAX_BYTES = Math.round((maxMb || 8) * 1024 * 1024);
    if (file.size > 100 * 1024 * 1024) throw new Error('File too large (max 100 MB raw).');
    const cleanName = String(file.name || 'Custom Song').replace(/\.[^.]+$/, '').slice(0, 48);
    const isVideo = /^video\//i.test(file.type || '') || /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name || '');

    // If it's already a compact audio file (<= 2.2 MB and NOT a video), keep original crisp audio!
    if (!isVideo && file.size <= 2.2 * 1024 * 1024) {
      const dataUrl = await blobToDataUrl(file);
      const dur = await probeAudioDuration(dataUrl);
      return {
        dataUrl,
        durationSec: Math.max(5, Math.min(600, dur)),
        sizeBytes: file.size,
        origSizeBytes: file.size,
        name: cleanName,
        wasVideo: false,
        compressed: false
      };
    }

    // Extract & compress audio track from video or large audio file via Web Audio API
    const ab = await file.arrayBuffer();
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) throw new Error('Audio decoding not supported in this browser.');
    const tmpCtx = new AC();
    let decoded;
    try {
      decoded = await tmpCtx.decodeAudioData(ab.slice(0));
    } finally {
      try { tmpCtx.close(); } catch (_) {}
    }
    const durSec = Math.max(1, Math.min(600, decoded.duration || 60));
    // Pick sample rate so 8-bit mono WAV stays comfortably under MAX_BYTES (cap at 22050 Hz)
    const targetBytes = Math.min(MAX_BYTES, 4.5 * 1024 * 1024);
    const maxRate = Math.floor(targetBytes / durSec);
    const sr = Math.max(8000, Math.min(22050, maxRate));
    const outLen = Math.max(1, Math.floor(durSec * sr));
    const mono = new Float32Array(outLen);
    const chCount = decoded.numberOfChannels || 1;
    const srcRate = decoded.sampleRate || 44100;
    const ratio = srcRate / sr;
    const channels = [];
    for (let c = 0; c < chCount; c++) channels.push(decoded.getChannelData(c));
    for (let i = 0; i < outLen; i++) {
      const si = Math.min(decoded.length - 1, Math.floor(i * ratio));
      let sum = 0;
      for (let c = 0; c < chCount; c++) sum += channels[c][si];
      mono[i] = sum / chCount;
    }
    const wavBlob = encodeMonoWav8(mono, sr);
    const dataUrl = await blobToDataUrl(wavBlob);
    return {
      dataUrl,
      durationSec: Math.max(5, Math.min(600, durSec)),
      sizeBytes: wavBlob.size,
      origSizeBytes: file.size,
      name: cleanName,
      wasVideo: isVideo,
      compressed: true
    };
  }

  async function saveLevelAudio(audioId, dataUrl) {
    if (!audioId || !dataUrl) return false;
    await saveSongIDB(audioId, dataUrl);
    return true;
  }

  async function loadLevelAudio(audioId) {
    if (!audioId) return '';
    return await loadSongIDB(audioId);
  }

  function downloadLevelAudio(audioId, onProgress) {
    return new Promise(async (resolve) => {
      if (!audioId) { resolve(''); return; }
      const cached = await loadSongIDB(audioId);
      if (cached) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve(cached);
        return;
      }
      let done = false;
      let lastGot = -1;
      let lastProgAt = Date.now();
      const startedAt = Date.now();

      const reqMissing = () => {
        try {
          if (!global.AGOrbNet || !AGOrbNet.broadcastTransient) return;
          const st = adminSongParts.get(audioId);
          if (st && st.total > 0 && st.got > 0) {
            const missing = [];
            for (let i = 0; i < st.total; i++) {
              if (st.parts[i] === undefined) missing.push(i);
            }
            if (missing.length) {
              AGOrbNet.broadcastTransient('admin_song_req', { songId: audioId, evId: audioId, missing: missing.slice(0, 80) });
              return;
            }
          }
          AGOrbNet.broadcastTransient('admin_song_req', { songId: audioId, evId: audioId });
        } catch (_) {}
      };
      reqMissing();
      const iv = setInterval(() => {
        if (done) { clearInterval(iv); return; }
        const ready = adminSongCache.get(audioId);
        if (ready) {
          done = true;
          clearInterval(iv);
          if (typeof onProgress === 'function') onProgress(100);
          resolve(ready);
          return;
        }
        const st = adminSongParts.get(audioId);
        if (st && st.total > 0) {
          const pct = Math.min(99, Math.round((st.got / st.total) * 100));
          if (typeof onProgress === 'function') onProgress(pct);
          if (st.got !== lastGot) {
            lastGot = st.got;
            lastProgAt = Date.now();
          }
        }
        if (Date.now() - startedAt > 25000) {
          done = true;
          clearInterval(iv);
          resolve('');
          return;
        }
        if (Date.now() - lastProgAt > 2400) {
          lastProgAt = Date.now();
          reqMissing();
        }
      }, 250);
    });
  }

  function promptLevelAudioDownload(opts) {
    return new Promise(async (resolve) => {
      const o = opts || {};
      const audioId = String(o.audioId || '').trim();
      const inlineAudio = String(o.inlineAudio || '').trim();
      if (inlineAudio) {
        if (audioId) saveSongIDB(audioId, inlineAudio);
        resolve({ ok: true, dataUrl: inlineAudio, cached: true });
        return;
      }
      if (audioId) {
        const cached = await loadSongIDB(audioId);
        if (cached) {
          resolve({ ok: true, dataUrl: cached, cached: true });
          return;
        }
      }
      if (typeof document === 'undefined' || !audioId) {
        resolve({ ok: false, skipped: true });
        return;
      }
      const old = document.getElementById('ug-lvl-audio-modal');
      if (old && old.parentNode) old.parentNode.removeChild(old);

      const szMb = o.sizeBytes ? ((o.sizeBytes / (1024 * 1024)).toFixed(2) + ' MB') : 'custom audio';
      const overlay = document.createElement('div');
      overlay.id = 'ug-lvl-audio-modal';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(2,6,23,.84);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';
      const card = document.createElement('div');
      card.style.cssText = 'width:min(410px,94vw);background:linear-gradient(180deg,#0f172a,#070d1c);border:2px solid #00e5ff;border-radius:18px;padding:18px;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.78),0 0 28px rgba(0,229,255,.28);';
      card.innerHTML = `
        <div style="font-size:17px;font-weight:900;color:#67e8f9;margin-bottom:6px">🎵 Download Song for This Level?</div>
        <p style="margin:0 0 10px;font-size:13px;color:#cbd5e1;line-height:1.5">
          <b>${esc(o.levelName || 'This level')}</b> uses a custom uploaded song:<br>
          <span style="color:#fde047;font-weight:800">${esc(o.songName || 'Custom Audio')}</span> <span style="color:#94a3b8">(${esc(szMb)})</span>
        </p>
        <p style="margin:0 0 12px;font-size:12px;color:#94a3b8;line-height:1.45">
          This audio will only be downloaded and saved for this level so it plays smoothly whenever you play it.
        </p>
        <div id="ug-la-prog-wrap" style="display:none;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#86efac;margin-bottom:4px">
            <span id="ug-la-status">Downloading audio for level…</span>
            <span id="ug-la-pct">0%</span>
          </div>
          <div style="height:8px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden">
            <div id="ug-la-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#00e5ff,#39ff14);transition:width .15s"></div>
          </div>
        </div>
        <div id="ug-la-btns" style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="ug-la-dl" style="flex:1.4;padding:10px 12px;border-radius:11px;border:0;background:linear-gradient(135deg,#00e5ff,#39ff14);color:#041510;font:900 13px system-ui,sans-serif;cursor:pointer">⬇ Download Audio &amp; Play</button>
          <button type="button" id="ug-la-skip" style="flex:1;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#cbd5e1;font:800 12.5px system-ui,sans-serif;cursor:pointer">🔇 Play Without Song</button>
        </div>
      `;
      overlay.appendChild(card);
      document.body.appendChild(overlay);

      const finish = (res) => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        resolve(res);
      };
      card.querySelector('#ug-la-skip').onclick = () => finish({ ok: false, skipped: true });
      card.querySelector('#ug-la-dl').onclick = async () => {
        const dlBtn = card.querySelector('#ug-la-dl');
        const pw = card.querySelector('#ug-la-prog-wrap');
        const pctEl = card.querySelector('#ug-la-pct');
        const barEl = card.querySelector('#ug-la-bar');
        const stEl = card.querySelector('#ug-la-status');
        dlBtn.disabled = true;
        dlBtn.style.opacity = '0.5';
        pw.style.display = 'block';
        const dataUrl = await downloadLevelAudio(audioId, (pct) => {
          if (pctEl) pctEl.textContent = pct + '%';
          if (barEl) barEl.style.width = pct + '%';
        });
        if (dataUrl) {
          finish({ ok: true, dataUrl, cached: false });
        } else {
          if (stEl) { stEl.style.color = '#f87171'; stEl.textContent = 'Creator/peers offline — playing without custom song.'; }
          setTimeout(() => finish({ ok: false, unavailable: true }), 1300);
        }
      };
    });
  }

  function startSongEvent(ev) {
    stopSongPlayer();
    activeSongId = ev.id;
    let cancelled = false;
    let endTimer = null;
    let pollTimer = null;

    const pill = document.createElement('div');
    pill.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:2147483645;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:rgba(10,16,34,0.94);border:1.5px solid #00e5ff;color:#e5edff;font:700 12.5px system-ui,-apple-system,sans-serif;box-shadow:0 8px 28px rgba(0,229,255,0.35);backdrop-filter:blur(8px);max-width:90vw;';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = '🎵 ' + (ev.songName || 'Admin Song') + (ev._preview ? ' (Preview)' : '');
    titleSpan.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;';
    const statusSpan = document.createElement('span');
    statusSpan.style.cssText = 'font-size:11px;color:#7dd3fc;';
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.textContent = '🔊';
    muteBtn.style.cssText = 'all:unset;cursor:pointer;padding:3px 7px;border-radius:999px;background:rgba(255,255,255,0.12);font-size:12px;';
    const tapBtn = document.createElement('button');
    tapBtn.type = 'button';
    tapBtn.textContent = '▶ Tap to Hear';
    tapBtn.style.cssText = 'all:unset;cursor:pointer;display:none;padding:4px 10px;border-radius:999px;background:linear-gradient(135deg,#00e5ff,#39ff14);color:#041019;font-weight:900;font-size:12px;';
    pill.append(titleSpan, statusSpan, tapBtn, muteBtn);
    (document.body || document.documentElement).appendChild(pill);
    activeSongPill = pill;

    const beginAudio = (srcData) => {
      if (cancelled || activeSongId !== ev.id || !srcData) return;
      statusSpan.textContent = '';
      const audio = new Audio(srcData);
      audio.volume = 0.85;
      activeSongAudio = audio;
      muteBtn.onclick = () => {
        audio.muted = !audio.muted;
        muteBtn.textContent = audio.muted ? '🔇' : '🔊';
      };

      const getTargetSec = () => {
        const baseOff = Math.max(0, Number(ev.startOffsetSec) || 0);
        const liveEl = ev._preview ? 0 : Math.max(0, (Date.now() - (ev.startT || Date.now())) / 1000);
        return baseOff + liveEl;
      };

      const seekAndPlay = () => {
        if (cancelled || activeSongId !== ev.id) return;
        const targetSec = getTargetSec();
        if (isFinite(audio.duration) && audio.duration > 0 && targetSec >= audio.duration - 0.15) {
          stopSongPlayer();
          return;
        }
        try {
          if (targetSec > 0.1 && isFinite(audio.duration) && targetSec < audio.duration) {
            audio.currentTime = targetSec;
          }
        } catch (_) {}
        const p = audio.play();
        if (p && p.catch) {
          p.catch(() => {
            // Try playing via already-unlocked Web AudioContext before showing Tap to Hear!
            const ac = getUnlockedAudioCtx();
            if (ac && ac.state === 'running') {
              fetch(srcData)
                .then(r => r.arrayBuffer())
                .then(ab => ac.decodeAudioData(ab))
                .then(buf => {
                  if (cancelled || activeSongId !== ev.id) return;
                  const el2 = getTargetSec();
                  if (el2 >= buf.duration - 0.15) { stopSongPlayer(); return; }
                  const src = ac.createBufferSource();
                  const gain = ac.createGain();
                  gain.gain.value = 0.85;
                  src.buffer = buf;
                  src.connect(gain);
                  gain.connect(ac.destination);
                  src.start(0, el2);
                  activeSongAudio = {
                    muted: false,
                    pause() { try { src.stop(); } catch (_) {} },
                    set src(_) {},
                    get muted() { return gain.gain.value === 0; },
                    set muted(v) { gain.gain.value = v ? 0 : 0.85; }
                  };
                  muteBtn.onclick = () => {
                    const m = gain.gain.value > 0;
                    gain.gain.value = m ? 0 : 0.85;
                    muteBtn.textContent = m ? '🔇' : '🔊';
                  };
                  src.onended = () => { if (activeSongId === ev.id) stopSongPlayer(); };
                  tapBtn.style.display = 'none';
                })
                .catch(() => {
                  tapBtn.style.display = 'inline-block';
                });
              return;
            }
            tapBtn.style.display = 'inline-block';
            // Also auto-start on the player's very next click/tap anywhere on the page!
            pendingUnlockCallbacks.push(() => {
              if (cancelled || activeSongId !== ev.id) return;
              const el2 = getTargetSec();
              try { if (el2 > 0.1 && isFinite(audio.duration) && el2 < audio.duration) audio.currentTime = el2; } catch (_) {}
              audio.play().then(() => { tapBtn.style.display = 'none'; }).catch(() => {});
            });
          });
        }
      };

      tapBtn.onclick = () => {
        const el2 = getTargetSec();
        try {
          if (el2 > 0.1 && isFinite(audio.duration) && el2 < audio.duration) {
            audio.currentTime = el2;
          }
        } catch (_) {}
        audio.play().then(() => { tapBtn.style.display = 'none'; }).catch(() => {});
      };

      if (audio.readyState >= 1) {
        seekAndPlay();
      } else {
        audio.addEventListener('loadedmetadata', seekAndPlay, { once: true });
        audio.load();
      }

      if (ev.endT && ev.endT > Date.now()) {
        endTimer = setTimeout(() => { if (activeSongId === ev.id) stopSongPlayer(); }, Math.max(500, ev.endT - Date.now()));
      }
      audio.onended = () => { if (activeSongId === ev.id) stopSongPlayer(); };
    };

    const directData = ev.songUrl || ev.songData || ev.inlineData || (ev.songId ? adminSongCache.get(ev.songId) : '');
    if (directData) {
      beginAudio(directData);
    } else if (ev.songId) {
      statusSpan.textContent = 'Buffering…';
      loadSongIDB(ev.songId).then(cached => {
        if (cancelled || activeSongId !== ev.id) return;
        if (cached) {
          beginAudio(cached);
        } else {
          let lastGot = -1;
          let lastProgressAt = Date.now();
          const reqMissing = () => {
            try {
              if (!global.AGOrbNet || !AGOrbNet.broadcastTransient) return;
              const st = adminSongParts.get(ev.songId);
              if (st && st.total > 0 && st.got > 0) {
                const missing = [];
                for (let i = 0; i < st.total; i++) {
                  if (st.parts[i] === undefined) missing.push(i);
                }
                if (missing.length) {
                  AGOrbNet.broadcastTransient('admin_song_req', { songId: ev.songId, evId: ev.id, missing: missing.slice(0, 80) });
                  return;
                }
              }
              AGOrbNet.broadcastTransient('admin_song_req', { songId: ev.songId, evId: ev.id });
            } catch (_) {}
          };
          reqMissing();
          pollTimer = setInterval(() => {
            if (cancelled || activeSongId !== ev.id) { clearInterval(pollTimer); return; }
            const ready = adminSongCache.get(ev.songId);
            if (ready) {
              clearInterval(pollTimer);
              beginAudio(ready);
              return;
            }
            const st = adminSongParts.get(ev.songId);
            if (st && st.total > 0) {
              const pct = Math.min(99, Math.round((st.got / st.total) * 100));
              statusSpan.textContent = `Buffering ${pct}%…`;
              if (st.got !== lastGot) {
                lastGot = st.got;
                lastProgressAt = Date.now();
              }
            }
            if (Date.now() - lastProgressAt > 2600) {
              lastProgressAt = Date.now();
              reqMissing();
            }
          }, 300);
        }
      });
    }

    return () => {
      cancelled = true;
      if (endTimer) clearTimeout(endTimer);
      if (pollTimer) clearInterval(pollTimer);
      if (activeSongId === ev.id) stopSongPlayer();
    };
  }

  function startGpClickEvent(ev) {
    let active = true;
    const timers = new Set();
    let curOrb = null;

    function spawnOneOrb() {
      if (!active || Date.now() >= (ev.endT || 0)) return;
      if (curOrb && curOrb.parentNode) curOrb.parentNode.removeChild(curOrb);
      playCrystalShardSfx('spawn');
      const orb = document.createElement('button');
      orb.type = 'button';
      const xPct = 10 + Math.random() * 78;
      const yPct = 14 + Math.random() * 70;
      orb.style.cssText = `position:fixed;left:${xPct.toFixed(1)}vw;top:${yPct.toFixed(1)}vh;z-index:2147483646;width:64px;height:64px;border-radius:50%;border:2.5px solid #39ff14;background:radial-gradient(circle,#0a2a2e 0%,#061326 70%);box-shadow:0 0 24px #00e5ff,0 0 36px #39ff14;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:900 11px system-ui,sans-serif;transform:translate(-50%,-50%) scale(1);transition:transform 0.08s ease;padding:0;`;
      orb.innerHTML = `${gpIconHtml(26)}<span style="color:#86efac;font-size:10px;margin-top:1px">+1 GP</span>`;
      let clicked = false;
      const killTimer = setTimeout(() => {
        timers.delete(killTimer);
        if (!clicked && orb.parentNode) orb.parentNode.removeChild(orb);
        if (curOrb === orb) curOrb = null;
      }, 1000); // Exact 1.0 second click window!
      timers.add(killTimer);

      orb.onpointerdown = (e) => {
        e.stopPropagation();
        if (clicked) return;
        clicked = true;
        clearTimeout(killTimer);
        timers.delete(killTimer);
        playCrystalShardSfx('collect');
        const pop = document.createElement('div');
        pop.textContent = ev._preview ? '+1 GP! (Preview)' : '+1 GP!';
        pop.style.cssText = `position:fixed;left:${orb.style.left};top:${orb.style.top};z-index:2147483647;transform:translate(-50%,-50%);color:#39ff14;font:900 20px system-ui,sans-serif;text-shadow:0 0 14px #00e5ff,0 0 20px #39ff14;pointer-events:none;transition:all 0.65s ease-out;`;
        (document.body || document.documentElement).appendChild(pop);
        requestAnimationFrame(() => { pop.style.transform = 'translate(-50%,-130%) scale(1.2)'; pop.style.opacity = '0'; });
        setTimeout(() => { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 700);
        if (orb.parentNode) orb.parentNode.removeChild(orb);
        if (curOrb === orb) curOrb = null;
        if (!ev._preview) {
          awardGP(1, 'GamePoint Click Event');
        }
      };
      (document.body || document.documentElement).appendChild(orb);
      curOrb = orb;
    }

    // Spawn first orb quickly (0.7s), then 1 GamePoint every 10 seconds until endT
    const firstT = setTimeout(() => {
      timers.delete(firstT);
      spawnOneOrb();
      const iv = setInterval(() => {
        if (!active || Date.now() >= (ev.endT || 0)) {
          clearInterval(iv);
          timers.delete(iv);
          return;
        }
        spawnOneOrb();
      }, 10000);
      timers.add(iv);
    }, 700);
    timers.add(firstT);

    return () => {
      active = false;
      timers.forEach(t => { clearTimeout(t); clearInterval(t); });
      timers.clear();
      if (curOrb && curOrb.parentNode) curOrb.parentNode.removeChild(curOrb);
      curOrb = null;
    };
  }

  const remoteMp3Cache = new Map();
  let sfxUnlockToast = null;

  function showSfxTapToast(label) {
    if (typeof document === 'undefined') return;
    if (sfxUnlockToast && sfxUnlockToast.parentNode) sfxUnlockToast.parentNode.removeChild(sfxUnlockToast);
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '🔊 Tap to hear: ' + (label || 'Admin Sound');
    b.style.cssText = 'position:fixed;bottom:86px;right:14px;z-index:2147483647;padding:8px 14px;border-radius:999px;border:1.5px solid #39ff14;background:rgba(10,18,36,0.96);color:#fff;font:800 12.5px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 24px rgba(0,229,255,0.45);';
    b.onclick = () => {
      const ac = getUnlockedAudioCtx();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      if (b.parentNode) b.parentNode.removeChild(b);
      if (sfxUnlockToast === b) sfxUnlockToast = null;
    };
    (document.body || document.documentElement).appendChild(b);
    sfxUnlockToast = b;
    setTimeout(() => {
      if (b.parentNode) b.parentNode.removeChild(b);
      if (sfxUnlockToast === b) sfxUnlockToast = null;
    }, 5000);
  }

  function playRemoteMp3(url, cacheKey, volume, label) {
    if (!url) return;
    const vol = typeof volume === 'number' ? volume : 0.95;
    const playHtml = () => {
      try {
        const a = new Audio(url);
        a.volume = vol;
        const p = a.play();
        if (p && p.catch) {
          p.catch(() => {
            showSfxTapToast(label);
            pendingUnlockCallbacks.push(() => {
              if (sfxUnlockToast && sfxUnlockToast.parentNode) sfxUnlockToast.parentNode.removeChild(sfxUnlockToast);
              try { const a2 = new Audio(url); a2.volume = vol; a2.play().catch(() => {}); } catch (_) {}
            });
          });
        }
      } catch (_) {}
    };

    try {
      const ac = ugSharedAC; // Only use Web Audio path if ALREADY unlocked & running — NEVER hang on suspended ac.resume()!
      if (!ac || ac.state !== 'running') {
        playHtml();
        return;
      }
      const fireBuf = (buf) => {
        try {
          const src = ac.createBufferSource();
          src.buffer = buf;
          const g = ac.createGain();
          g.gain.value = vol;
          src.connect(g);
          g.connect(ac.destination);
          src.start(0);
        } catch (_) { playHtml(); }
      };
      const cached = remoteMp3Cache.get(cacheKey);
      if (cached) { fireBuf(cached); return; }
      fetch(url)
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status)))
        .then(ab => ac.decodeAudioData(ab))
        .then(buf => { remoteMp3Cache.set(cacheKey, buf); fireBuf(buf); })
        .catch(playHtml);
    } catch (_) { playHtml(); }
  }

  function playSnapSfx() {
    playRemoteMp3('./sfx/snap.mp3', '__snap__', 1.0, '🫰 SNAP!');
  }

  const SNAP_HOLD_MS = 1000;  // 1s pure white hold
  const SNAP_FADE_MS = 4000;  // 4s smooth fade revealing effects behind flash
  const SNAP_FLASH_MS = SNAP_HOLD_MS + SNAP_FADE_MS; // 5s total flash
  let snapFlashRaf = 0;
  let snapFlashEndTimer = 0;

  function clearSnapFlash() {
    if (snapFlashRaf) { cancelAnimationFrame(snapFlashRaf); snapFlashRaf = 0; }
    if (snapFlashEndTimer) { clearTimeout(snapFlashEndTimer); snapFlashEndTimer = 0; }
    if (typeof document === 'undefined') return;
    const old = document.getElementById('ug-snap-flash');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function triggerSnapFlash(elapsedMs) {
    if (typeof document === 'undefined') return;
    const el = Math.max(0, Number(elapsedMs) || 0);
    if (el >= SNAP_FLASH_MS) return;
    clearSnapFlash();
    const fl = document.createElement('div');
    fl.id = 'ug-snap-flash';
    fl.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#ffffff;opacity:1;pointer-events:none;will-change:opacity;';
    (document.body || document.documentElement).appendChild(fl);
    const flashStartT = Date.now() - el;
    // Wall-clock rAF fade: immune to setTimeout drift/hiccups and can NEVER end randomly mid-fade!
    const step = () => {
      if (!fl.isConnected) { snapFlashRaf = 0; return; }
      const t = Date.now() - flashStartT;
      if (t >= SNAP_FLASH_MS) {
        clearSnapFlash();
        return;
      }
      if (t <= SNAP_HOLD_MS) {
        fl.style.opacity = '1';
      } else {
        const p = (t - SNAP_HOLD_MS) / SNAP_FADE_MS;
        const op = Math.max(0, Math.pow(1 - p, 1.5));
        fl.style.opacity = op.toFixed(4);
      }
      snapFlashRaf = requestAnimationFrame(step);
    };
    step();
    // Safety cleanup if rAF is paused (e.g. backgrounded tab)
    snapFlashEndTimer = setTimeout(() => {
      if (fl.isConnected && Date.now() - flashStartT >= SNAP_FLASH_MS - 30) clearSnapFlash();
    }, Math.max(60, SNAP_FLASH_MS - el + 80));
  }

  const snapLocalReadyMap = new Map(); // evId -> local songStartAt timestamp
  const ugPageBootAt = Date.now();

  function startSnapEvent(ev) {
    let cancelled = false;
    let delayTimer = null;
    let songCleanup = null;
    let gpCleanup = null;

    const now = Date.now();
    const localStartT = ev.startT || now;
    const elapsedMs = Math.max(0, now - localStartT);
    // Song begins right as the white flash starts fading away (after the 1s white hold)
    const songStartAt = localStartT + SNAP_HOLD_MS;
    snapLocalReadyMap.set(ev.id, songStartAt);

    // Only play the snap SFX if we caught the snap fresh (< 1.5s old); never play a delayed snap sound!
    if (elapsedMs < 1500) {
      playSnapSfx();
    }
    if (elapsedMs < SNAP_FLASH_MS) {
      triggerSnapFlash(elapsedMs);
    }

    const startAsFadeBegins = () => {
      if (cancelled) return;
      if (ev.endT && Date.now() >= ev.endT) return;
      const extras = Array.isArray(ev.extraEffects) ? ev.extraEffects : [];
      if (ev.songUrl || ev.songData || ev.inlineData || ev.songId) {
        const songEv = Object.assign({}, ev, {
          id: ev.id + '_song',
          type: 'song',
          startT: songStartAt
        });
        songCleanup = startSongEvent(songEv);
      }
      if (extras.includes('gp_click')) {
        gpCleanup = startGpClickEvent(Object.assign({}, ev, { id: ev.id + '_gp', type: 'gp_click' }));
      }
    };

    const delayMs = Math.max(0, songStartAt - Date.now());
    delayTimer = setTimeout(startAsFadeBegins, delayMs);

    return () => {
      cancelled = true;
      snapLocalReadyMap.delete(ev.id);
      if (delayTimer) clearTimeout(delayTimer);
      if (songCleanup) { try { songCleanup(); } catch (_) {} }
      if (gpCleanup) { try { gpCleanup(); } catch (_) {} }
    };
  }

  function fmtCubeTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    if (s >= 60) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return m + ':' + String(r).padStart(2, '0');
    }
    return s + 's';
  }

  function renderEventCubes(activeEvs) {
    if (typeof document === 'undefined') return;
    const cubes = (activeEvs || []).filter(ev => ev && ev.type !== 'song');
    let dock = document.getElementById('ug-event-cubes-dock');
    if (!cubes.length) {
      if (dock && dock.parentNode) dock.parentNode.removeChild(dock);
      if (activeSongPill) activeSongPill.style.bottom = '14px';
      return;
    }
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'ug-event-cubes-dock';
      dock.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:2147483644;display:flex;flex-direction:row;align-items:flex-end;gap:8px;flex-wrap:wrap;pointer-events:none;max-width:92vw;';
      (document.body || document.documentElement).appendChild(dock);
    }
    if (activeSongPill) activeSongPill.style.bottom = '90px';

    const meta = {
      gp_click: { icon: '💎', label: 'GP Click', col: '#39ff14', bg: 'rgba(6,28,22,0.92)' },
      fireworks: { icon: '🎆', label: 'Fireworks', col: '#ffd400', bg: 'rgba(28,20,6,0.92)' },
      lazers: { icon: '🪩', label: 'Lazers', col: '#f472b6', bg: 'rgba(28,8,26,0.92)' },
      fire_aura: { icon: '🔥', label: 'Fire Aura', col: '#00ffc8', bg: 'rgba(4,28,28,0.92)' },
      snap: { icon: '🔥', label: 'SNAP Aura', col: '#00ffc8', bg: 'rgba(4,28,28,0.92)' }
    };
    const now = Date.now();
    dock.innerHTML = cubes.map(ev => {
      const m = meta[ev.type] || { icon: '✨', label: ev.type, col: '#00e5ff', bg: 'rgba(10,16,34,0.92)' };
      const b = localEventBoundsMap.get(ev.id);
      const effEnd = (b && b.endT) || ev.endT || 0;
      const rem = effEnd ? Math.max(0, (effEnd - now) / 1000) : 0;
      return `<div style="width:66px;height:66px;border-radius:14px;background:${m.bg};border:1.8px solid ${m.col};box-shadow:0 0 16px ${m.col}55,0 6px 18px rgba(0,0,0,0.55);backdrop-filter:blur(8px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:4px;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;text-align:center;">
        <div style="font-size:20px;line-height:1">${m.icon}</div>
        <div style="font-size:9.5px;font-weight:800;color:#e2e8f0;line-height:1.1;white-space:nowrap">${m.label}</div>
        <div style="font-size:12px;font-weight:900;color:${m.col};line-height:1.1;letter-spacing:0.3px">${fmtCubeTime(rem)}</div>
      </div>`;
    }).join('');
  }

  const localEventBoundsMap = new Map(); // evId -> { startT, endT } anchored to receiver's local clock via _age/_rxAt
  const livePushedEvents = new Map(); // evId -> { doc, rxAt } so stale db snapshots never cancel a live-pushed event

  function getEventLocalBounds(ev, isLivePush) {
    if (!ev || !ev.id) return null;
    const now = Date.now();
    if (localEventBoundsMap.has(ev.id)) {
      const b = localEventBoundsMap.get(ev.id);
      return (b.endT > now) ? b : null;
    }
    const totalMs = Math.max(3, Number(ev.durationSec) || 30) * 1000 + (ev.type === 'snap' ? SNAP_FLASH_MS : 0);
    let elapsedMs = 0;
    if (typeof ev._rxAt === 'number' && ev._rxAt > 0) {
      elapsedMs = Math.max(0, now - ev._rxAt);
    } else if (typeof ev._age === 'number' && ev._age >= 0) {
      elapsedMs = ev._age;
    } else if (isLivePush) {
      elapsedMs = 0;
    } else if (ev.startT > 0) {
      elapsedMs = Math.max(0, now - ev.startT);
    }
    // If the event is ALREADY OVER, never start it!
    if (elapsedMs >= totalMs) return null;
    const bounds = { startT: now - elapsedMs, endT: (now - elapsedMs) + totalMs };
    localEventBoundsMap.set(ev.id, bounds);
    return bounds;
  }

  function reconcileAdminEvents() {
    const now = Date.now();
    // Merge db-backed docs + live-pushed events (prevents race where db snapshot fires before dbop arrives)
    const mergedMap = new Map();
    for (const d of adminEventDocs) {
      if (d && d.id && !d._deleted) mergedMap.set(d.id, d);
    }
    for (const [id, rec] of livePushedEvents) {
      const b = localEventBoundsMap.get(id);
      if (b && b.endT <= now) { livePushedEvents.delete(id); continue; }
      if (!mergedMap.has(id) && rec.doc) mergedMap.set(id, rec.doc);
    }
    const all = [...mergedMap.values(), ...previewEventMap.values()];
    const activeIds = new Set();
    const activeMatched = [];

    let maxFw = 0, maxLz = 0, maxFa = 0;
    for (const ev of all) {
      if (!ev || !ev.id || ev._deleted) continue;
      let effStartT = ev.startT || now;
      let effEndT = ev.endT || (now + 10000);
      if (!ev._preview) {
        const b = getEventLocalBounds(ev, false);
        if (!b || b.endT <= now) continue;
        effStartT = b.startT;
        effEndT = b.endT;
      } else if (effEndT <= now) {
        continue;
      }
      if (!matchesEventTarget(ev)) continue;
      activeIds.add(ev.id);
      activeMatched.push(ev);

      if (ev.type === 'fireworks') {
        if (effEndT > maxFw) maxFw = effEndT;
      } else if (ev.type === 'lazers') {
        if (effEndT > maxLz) maxLz = effEndT;
      } else if (ev.type === 'fire_aura') {
        if (effEndT > maxFa) maxFa = effEndT;
      } else if (ev.type === 'snap') {
        if (!runningEvents.has(ev.id)) {
          runningEvents.set(ev.id, { ev, cleanup: startSnapEvent(Object.assign({}, ev, { startT: effStartT, endT: effEndT })) });
        }
        // Start Fire Aura + chosen screen effects IMMEDIATELY behind the white flash so they appear as the flash fades away!
        const extras = Array.isArray(ev.extraEffects) ? ev.extraEffects : [];
        if (ev.fireAura !== false && effEndT > maxFa) maxFa = effEndT;
        if (extras.includes('fireworks') && effEndT > maxFw) maxFw = effEndT;
        if (extras.includes('lazers') && effEndT > maxLz) maxLz = effEndT;
      } else if (!runningEvents.has(ev.id)) {
        let cleanup = () => {};
        const effEv = Object.assign({}, ev, { startT: effStartT, endT: effEndT });
        if (ev.type === 'song') cleanup = startSongEvent(effEv);
        else if (ev.type === 'gp_click') cleanup = startGpClickEvent(effEv);
        runningEvents.set(ev.id, { ev: effEv, cleanup });
      }
    }

    // Stop any running events that expired or were cancelled
    for (const [id, entry] of runningEvents) {
      if (!activeIds.has(id)) {
        try { entry.cleanup(); } catch (_) {}
        runningEvents.delete(id);
      }
    }

    fwActiveUntil = maxFw;
    lzActiveUntil = maxLz;
    faActiveUntil = maxFa;
    if (fwActiveUntil > now || lzActiveUntil > now || faActiveUntil > now) {
      ensureFxLoop();
    }
    renderEventCubes(activeMatched);
  }

  function handleIncomingLiveEvent(doc) {
    if (!doc || !doc.id || !doc.type) return;
    const b = getEventLocalBounds(doc, true);
    if (!b) return; // Already expired! Never play it!
    livePushedEvents.set(doc.id, { doc, rxAt: Date.now() });
    adminEventDocs = [...adminEventDocs.filter(x => x.id !== doc.id), doc];
    reconcileAdminEvents();
  }

  function handleIncomingStopEvent(evId) {
    if (evId) {
      localEventBoundsMap.delete(evId);
      livePushedEvents.delete(evId);
    } else {
      localEventBoundsMap.clear();
      livePushedEvents.clear();
    }
    adminEventDocs = evId ? adminEventDocs.filter(x => x.id !== evId) : [];
    reconcileAdminEvents();
  }

  let lastSeenSfxT = 0;

  function watchAdminEvents() {
    if (!db || adminEventsWatched) return;
    adminEventsWatched = true;
    try {
      db.collection('admin_events').onSnapshot(snap => {
        const docs = snap.docs.map(d => d.data()).filter(x => x && !x._deleted && x.id && x.type);
        adminEventDocs = docs;
        reconcileAdminEvents();
      }, () => {});
      // Also watch db-backed admin_sfx/latest (strictly rejects anything > 6s old so refresh NEVER replays old sounds!)
      db.doc('admin_sfx/latest').onSnapshot(snap => {
        if (!snap || !snap.exists) return;
        const pkt = snap.data();
        if (!pkt || !pkt.id) return;
        if (pkt.t && pkt.t > lastSeenSfxT) lastSeenSfxT = pkt.t;
        handleIncomingMemeSfx(pkt);
      }, () => {});
    } catch (_) {}

    // Instant P2P transient channels for zero-latency event start, stop, and 10MB chunked song streaming
    try {
      if (global.AGOrbNet && AGOrbNet.onTransient) {
        AGOrbNet.onTransient('admin_ev_live', doc => handleIncomingLiveEvent(doc));
        AGOrbNet.onTransient('admin_ev_stop', msg => handleIncomingStopEvent(msg && msg.evId ? msg.evId : ''));
        AGOrbNet.onTransient('admin_sfx_live', pkt => handleIncomingMemeSfx(pkt));
        AGOrbNet.onTransient('admin_song_chunk', pkt => {
          if (!pkt || !pkt.songId || typeof pkt.idx !== 'number' || !pkt.total) return;
          let st = adminSongParts.get(pkt.songId);
          if (!st || st.total !== pkt.total) {
            st = { total: pkt.total, parts: new Array(pkt.total), got: 0, evId: pkt.evId || '' };
            adminSongParts.set(pkt.songId, st);
          }
          if (st.parts[pkt.idx] === undefined) {
            st.parts[pkt.idx] = pkt.data || '';
            st.got++;
          }
          if (st.got >= st.total) {
            const full = st.parts.join('');
            adminSongParts.delete(pkt.songId);
            saveSongIDB(pkt.songId, full);
            reconcileAdminEvents();
          }
        });
        AGOrbNet.onTransient('admin_song_req', req => {
          if (!req || !req.songId) return;
          loadSongIDB(req.songId).then(dataUrl => {
            if (dataUrl) streamSongChunks(req.songId, req.evId || '', dataUrl, req.missing || null);
          });
        });
      }
    } catch (_) {}

    // Instant same-browser cross-tab channel (so switching tabs or playing on index.html starts immediately)
    try {
      if (typeof BroadcastChannel !== 'undefined' && !adminEvBC) {
        adminEvBC = new BroadcastChannel('ug_admin_events_bc');
        adminEvBC.onmessage = (e) => {
          const m = e && e.data;
          if (!m) return;
          if (m.kind === 'live' && m.doc) {
            if (m.songId && m.songData) adminSongCache.set(m.songId, m.songData);
            handleIncomingLiveEvent(m.doc);
          } else if (m.kind === 'stop') {
            handleIncomingStopEvent(m.evId || '');
          } else if (m.kind === 'sfx' && m.pkt) {
            handleIncomingMemeSfx(m.pkt);
          }
        };
      }
    } catch (_) {}

    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!adminEventDocs.length && !document.getElementById('ug-ev-hud')) return;
      reconcileAdminEvents();
    }, 1000);
  }

  function getActiveAdminEvents() {
    const now = Date.now();
    const out = [];
    for (const ev of adminEventDocs) {
      if (!ev || ev._deleted) continue;
      const b = getEventLocalBounds(ev, false);
      if (!b || b.endT <= now) continue;
      out.push(Object.assign({}, ev, { startT: b.startT, endT: b.endT }));
    }
    return out;
  }

  const ADMIN_BUILTIN_SONGS = [
    { id: 'verity', name: "Hey, It's Me, It's Verity", artist: 'User Original', url: './audio/beatbash/lv6_verity.mp3' },
    { id: 'echoes', name: 'Echoes', artist: 'User Original', url: './audio/beatbash/gr_echoes.mp3' },
    { id: 'dangerstorm', name: 'Danger Storm', artist: 'Kevin MacLeod', url: './audio/beatbash/lv4_dangerstorm.mp3' },
    { id: 'crowdhammer', name: 'Crowd Hammer', artist: 'Kevin MacLeod', url: './audio/beatbash/lv5_crowdhammer.mp3' },
    { id: 'aggressor', name: 'Aggressor', artist: 'Kevin MacLeod', url: './audio/beatbash/inst9_aggressor.mp3' },
    { id: 'cipher', name: 'Cipher', artist: 'Kevin MacLeod', url: './audio/beatbash/inst6_cipher.mp3' },
    { id: 'aitech', name: 'Aitech', artist: 'Kevin MacLeod', url: './audio/beatbash/lv2_aitech.mp3' },
    { id: 'crypto', name: 'Crypto', artist: 'Kevin MacLeod', url: './audio/beatbash/inst8_crypto.mp3' },
    { id: 'bigrock', name: 'Big Rock', artist: 'Kevin MacLeod', url: './audio/beatbash/lv3_bigrock.mp3' },
    { id: 'android', name: 'Android Sock Hop', artist: 'Kevin MacLeod', url: './audio/beatbash/inst7_android.mp3' },
    { id: 'monkeys', name: 'Monkeys Spinning Monkeys', artist: 'Kevin MacLeod', url: './audio/beatbash/lv1_monkeys.mp3' },
    { id: 'sugarplum', name: 'Dance of the Sugar Plum Fairy', artist: 'Tchaikovsky (Inst.)', url: './audio/beatbash/inst10_sugarplum.mp3' }
  ];

  async function adminTriggerEvent(payload) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const type = String((payload && payload.type) || '');
    if (!['song', 'gp_click', 'fireworks', 'lazers', 'fire_aura', 'snap'].includes(type)) return { err: 'Invalid event type.' };
    const durSec = Math.max(3, Math.min(3600, Math.round(+(payload.durationSec || 30))));
    const startOffsetSec = Math.max(0, Number(payload.startOffsetSec) || 0);
    const now = Date.now();
    const id = 'ev_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const hasAudioType = (type === 'song' || type === 'snap');
    const songUrl = hasAudioType ? String(payload.songUrl || '').trim() : '';
    const rawSongData = (hasAudioType && !songUrl) ? String(payload.songData || '') : '';
    if (type === 'song' && !songUrl && !rawSongData) return { err: 'Choose a built-in song or upload an audio/video file first.' };
    // Allow up to 10 MB raw file (~13.8 MB base64 data URL)
    if (hasAudioType && rawSongData.length > 14500000) return { err: 'Audio file must be 10 MB or smaller.' };
    const songId = (hasAudioType && rawSongData) ? ('sng_' + id) : '';
    if (songId && rawSongData) {
      await saveSongIDB(songId, rawSongData);
    }
    const inlineData = (hasAudioType && rawSongData && rawSongData.length <= 40000) ? rawSongData : '';
    const extraEffects = Array.isArray(payload.extraEffects)
      ? payload.extraEffects.filter(x => ['fireworks', 'lazers', 'gp_click'].includes(x))
      : [];
    const doc = {
      id,
      type,
      targetType: ['all', 'user', 'page'].includes(payload.targetType) ? payload.targetType : 'all',
      targetUser: String(payload.targetUser || '').trim(),
      targetUserName: String(payload.targetUserName || '').trim(),
      targetPage: String(payload.targetPage || '').trim(),
      durationSec: durSec,
      startOffsetSec,
      startT: now,
      endT: now + (type === 'snap' ? SNAP_FLASH_MS : 0) + durSec * 1000,
      songId,
      songUrl,
      songName: String(payload.songName || '').slice(0, 80),
      inlineData,
      fireAura: type === 'snap' ? (payload.fireAura !== false) : (type === 'fire_aura'),
      extraEffects,
      by: state.user,
      t: now
    };
    handleIncomingLiveEvent(Object.assign({}, doc, { _age: 0 }));
    try {
      const wireDoc = Object.assign({}, doc, { _age: 0 });
      if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
        AGOrbNet.broadcastTransient('admin_ev_live', wireDoc);
        setTimeout(() => {
          try {
            if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
              AGOrbNet.broadcastTransient('admin_ev_live', Object.assign({}, doc, { _age: 350 }));
            }
          } catch (_) {}
        }, 350);
      }
      if (adminEvBC) {
        adminEvBC.postMessage({ kind: 'live', doc: wireDoc, songId, songData: rawSongData });
      }
      if (songId && rawSongData && !inlineData) {
        streamSongChunks(songId, id, rawSongData, null);
      }
    } catch (_) {}
    await db.doc('admin_events/' + id).set(doc).catch(() => {});
    return { ok: true, event: doc };
  }

  async function adminStopEvent(evId) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const targets = evId ? adminEventDocs.filter(x => x.id === evId) : [...adminEventDocs];
    for (const ev of targets) {
      await db.doc('admin_events/' + ev.id).delete().catch(() => {});
    }
    adminEventDocs = evId ? adminEventDocs.filter(x => x.id !== evId) : [];
    reconcileAdminEvents();
    try {
      if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
        AGOrbNet.broadcastTransient('admin_ev_stop', { evId: evId || '' });
      }
      if (adminEvBC) {
        adminEvBC.postMessage({ kind: 'stop', evId: evId || '' });
      }
    } catch (_) {}
    return { ok: true };
  }

  function previewAdminEvent(payload) {
    const type = String((payload && payload.type) || '');
    if (!['song', 'gp_click', 'fireworks', 'lazers', 'fire_aura', 'snap'].includes(type)) return { err: 'Invalid event type.' };
    const durSec = Math.max(3, Math.min(300, Math.round(+(payload.durationSec || 15))));
    const startOffsetSec = Math.max(0, Number(payload.startOffsetSec) || 0);
    const now = Date.now();
    const id = 'prev_' + type + (type === 'snap' ? ('_' + now.toString(36)) : '');
    const hasAudioType = (type === 'song' || type === 'snap');
    const songUrl = hasAudioType ? String(payload.songUrl || '').trim() : '';
    const songData = (hasAudioType && !songUrl) ? String(payload.songData || '') : '';
    const extraEffects = Array.isArray(payload.extraEffects)
      ? payload.extraEffects.filter(x => ['fireworks', 'lazers', 'gp_click'].includes(x))
      : [];
    const ev = {
      id,
      type,
      targetType: 'all',
      durationSec: durSec,
      startOffsetSec,
      startT: now,
      endT: now + (type === 'snap' ? SNAP_FLASH_MS : 0) + durSec * 1000,
      songUrl,
      songName: String(payload.songName || '').slice(0, 80),
      songData,
      fireAura: type === 'snap' ? (payload.fireAura !== false) : (type === 'fire_aura'),
      extraEffects,
      _preview: true
    };
    if (type === 'song' && !ev.songUrl && !ev.songData) return { err: 'Choose a built-in song or upload an audio/video file first.' };
    previewEventMap.set(id, ev);
    reconcileAdminEvents();
    return { ok: true, id };
  }

  function stopPreviewEvents() {
    previewEventMap.clear();
    reconcileAdminEvents();
  }

  // ---- Built-In Admin Soundboard (50 Real Kid-Friendly Meme Sound Effects) ----
  const ADMIN_SOUNDBOARD = [
    // Classic Memes (12)
    { id: 'vine_boom', name: 'Vine Boom', icon: '💥', cat: 'Classic Memes' },
    { id: 'bruh', name: 'Bruh', icon: '🗿', cat: 'Classic Memes' },
    { id: 'fart_reverb', name: 'Fart with Reverb', icon: '💨', cat: 'Classic Memes' },
    { id: 'metal_pipe', name: 'Metal Pipe Falling', icon: '🔧', cat: 'Classic Memes' },
    { id: 'taco_bell', name: 'Taco Bell Bong', icon: '🔔', cat: 'Classic Memes' },
    { id: 'mlg_airhorn', name: 'MLG Airhorn', icon: '📯', cat: 'Classic Memes' },
    { id: 'sad_trombone', name: 'Sad Trombone', icon: '🎺', cat: 'Classic Memes' },
    { id: 'ba_dum_tss', name: 'Ba Dum Tss', icon: '🥁', cat: 'Classic Memes' },
    { id: 'crickets', name: 'Awkward Crickets', icon: '🦗', cat: 'Classic Memes' },
    { id: 'record_scratch', name: 'Record Scratch', icon: '💿', cat: 'Classic Memes' },
    { id: 'dramatic_dun', name: 'Dun Dun DUUUN!', icon: '😱', cat: 'Classic Memes' },
    { id: 'applause', name: 'Crowd Applause', icon: '👏', cat: 'Classic Memes' },
    // Explosions (8)
    { id: 'exp_classic', name: 'Classic Boom Explosion', icon: '💣', cat: 'Explosions' },
    { id: 'exp_nuke', name: 'Mega Nuke Blast', icon: '☢️', cat: 'Explosions' },
    { id: 'exp_fuse', name: 'Creeper Explosion', icon: '🟩', cat: 'Explosions' },
    { id: 'exp_cartoon', name: 'Cartoon Explosion', icon: '🧨', cat: 'Explosions' },
    { id: 'exp_plasma', name: 'Seismic Charge', icon: '🌌', cat: 'Explosions' },
    { id: 'exp_firework', name: 'Firework Explosion', icon: '🎇', cat: 'Explosions' },
    { id: 'exp_8bit', name: '8-Bit Explosion', icon: '👾', cat: 'Explosions' },
    { id: 'exp_thunder', name: 'Thunderclap Crash', icon: '⛈️', cat: 'Explosions' },
    // Gaming & Geometry Dash (12)
    { id: 'gd_fire_hole', name: 'GD: Fire in the Hole!', icon: '🔥', cat: 'Gaming & GD' },
    { id: 'gd_water_hill', name: 'GD: Water on the Hill!', icon: '🟢', cat: 'Gaming & GD' },
    { id: 'gd_crash', name: 'GD Death Sound', icon: '🔺', cat: 'Gaming & GD' },
    { id: 'gd_orb', name: 'Mario Jump', icon: '✨', cat: 'Gaming & GD' },
    { id: 'oof', name: 'Roblox Oof', icon: '🧱', cat: 'Gaming & GD' },
    { id: 'sus_alert', name: 'Among Us Role Reveal', icon: '📮', cat: 'Gaming & GD' },
    { id: 'victory_fanfare', name: 'Victory Fanfare', icon: '🏆', cat: 'Gaming & GD' },
    { id: 'level_up', name: 'Minecraft Level Up', icon: '⬆️', cat: 'Gaming & GD' },
    { id: 'coin_ding', name: 'Mario Coin', icon: '🪙', cat: 'Gaming & GD' },
    { id: 'game_over', name: 'Mario Game Over', icon: '📉', cat: 'Gaming & GD' },
    { id: 'pc_shutdown', name: 'Windows XP Shutdown', icon: '💻', cat: 'Gaming & GD' },
    { id: 'pc_error', name: 'Windows XP Error', icon: '⚠️', cat: 'Gaming & GD' },
    // Cartoon & Goofy (10)
    { id: 'boing', name: 'Cartoon Boing', icon: '🦘', cat: 'Cartoon & Goofy' },
    { id: 'whistle_up', name: 'Slide Whistle Up', icon: '🪈', cat: 'Cartoon & Goofy' },
    { id: 'whistle_down', name: 'Slide Whistle Down', icon: '🎢', cat: 'Cartoon & Goofy' },
    { id: 'bonk', name: 'Bonk!', icon: '🔨', cat: 'Cartoon & Goofy' },
    { id: 'squeaky_duck', name: 'Rubber Duck Squeak', icon: '🦆', cat: 'Cartoon & Goofy' },
    { id: 'banana_slip', name: 'Cartoon Slip', icon: '🍌', cat: 'Cartoon & Goofy' },
    { id: 'clown_honk', name: 'Clown Horn', icon: '🤡', cat: 'Cartoon & Goofy' },
    { id: 'laser_pew', name: 'Pew Pew Laser', icon: '🔫', cat: 'Cartoon & Goofy' },
    { id: 'bell_ding', name: 'Correct Answer Ding!', icon: '🛎️', cat: 'Cartoon & Goofy' },
    { id: 'buzzer_wrong', name: 'Wrong Answer Buzzer', icon: '❌', cat: 'Cartoon & Goofy' },
    // Hype, Voice & Alerts (8)
    { id: 'lets_go', name: "Let's Gooo!", icon: '🚀', cat: 'Hype & Voice' },
    { id: 'sheesh', name: 'Sheeeesh!', icon: '🥶', cat: 'Hype & Voice' },
    { id: 'skill_issue', name: 'Skill Issue', icon: '💀', cat: 'Hype & Voice' },
    { id: 'emotional_dmg', name: 'Emotional Damage!', icon: '💔', cat: 'Hype & Voice' },
    { id: 'no_way', name: 'OMG / Wow!', icon: '🤯', cat: 'Hype & Voice' },
    { id: 'tactical_alarm', name: 'Emergency Meeting!', icon: '🚨', cat: 'Hype & Voice' },
    { id: 'epic_gong', name: 'Epic Gong', icon: '🪘', cat: 'Hype & Voice' },
    { id: 'bass_drop', name: 'Epic Bass Drop', icon: '🎬', cat: 'Hype & Voice' }
  ];

  const seenSfxIds = new Set();

  function playMemeSound(soundId, label) {
    if (!soundId) return;
    const url = './sfx/sb/' + encodeURIComponent(soundId) + '.mp3';
    playRemoteMp3(url, 'sb_' + soundId, 0.95, label || soundId);
  }

  function handleIncomingMemeSfx(pkt) {
    if (!pkt || !pkt.soundId || !pkt.id) return;
    if (seenSfxIds.has(pkt.id)) return;
    // Strict freshness check: soundboard SFX are instant one-shots — if older than 6s, NEVER replay!
    const now = Date.now();
    let ageMs = 0;
    if (typeof pkt._rxAt === 'number' && pkt._rxAt > 0) {
      ageMs = Math.max(0, now - pkt._rxAt);
    } else if (typeof pkt._age === 'number' && pkt._age >= 0) {
      ageMs = pkt._age;
    } else if (pkt.t > 0) {
      ageMs = Math.max(0, now - pkt.t);
    }
    if (ageMs > 6000) {
      seenSfxIds.add(pkt.id);
      return;
    }
    seenSfxIds.add(pkt.id);
    if (seenSfxIds.size > 150) {
      const first = seenSfxIds.values().next().value;
      if (first) seenSfxIds.delete(first);
    }
    if (!matchesEventTarget(pkt)) return;
    playMemeSound(pkt.soundId, pkt.name || pkt.soundId);
  }

  function previewMemeSound(soundId) {
    const found = ADMIN_SOUNDBOARD.find(s => s.id === soundId);
    playMemeSound(soundId, found ? found.name : soundId);
    return { ok: true };
  }

  async function adminTriggerSoundboard(soundId, targetPayload) {
    await init();
    if (!state.user || !isAdminAccount(state) || !db) return { err: 'Admin only.' };
    const found = ADMIN_SOUNDBOARD.find(s => s.id === soundId);
    if (!found) return { err: 'Unknown sound.' };
    const now = Math.max(Date.now(), lastSeenSfxT + 1);
    lastSeenSfxT = now;
    const pkt = {
      id: 'sfx_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      soundId: found.id,
      name: found.name,
      targetType: ['all', 'user', 'page'].includes(targetPayload && targetPayload.targetType) ? targetPayload.targetType : 'all',
      targetUser: String((targetPayload && targetPayload.targetUser) || '').trim(),
      targetUserName: String((targetPayload && targetPayload.targetUserName) || '').trim(),
      targetPage: String((targetPayload && targetPayload.targetPage) || '').trim(),
      by: state.user,
      t: now
    };
    const wirePkt = Object.assign({}, pkt, { _age: 0 });
    handleIncomingMemeSfx(wirePkt);
    try {
      if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
        AGOrbNet.broadcastTransient('admin_sfx_live', wirePkt);
        setTimeout(() => {
          try {
            if (global.AGOrbNet && AGOrbNet.broadcastTransient) {
              AGOrbNet.broadcastTransient('admin_sfx_live', Object.assign({}, pkt, { _age: 350 }));
            }
          } catch (_) {}
        }, 350);
      }
      if (adminEvBC) {
        adminEvBC.postMessage({ kind: 'sfx', pkt: wirePkt });
      }
      await db.doc('admin_sfx/latest').set(pkt).catch(() => {});
    } catch (_) {}
    return { ok: true, sound: found };
  }

  // Hook global announcements + DM notifications + auto play tracking + GamePoints HUD right after init()
  const _origInit = init;
  init = function () {
    return _origInit().then(res => {
      watchGlobalAnnounce();
      watchDirectMessages();
      watchPlays();
      watchGP();
      watchFollows();
      watchUserGames();
      watchUserGameSaves();
      watchAdminEvents();
      updateGPHud();
      try {
        const base = (window.location.pathname || '').split('/').pop().toLowerCase();
        const gid = FILE_TO_GAME[base];
        if (gid && !window._ugPlayRecorded) {
          window._ugPlayRecorded = true;
          recordPlay(gid);
          startGameTimeTracker(gid);
        }
      } catch (_) {}
      return res;
    });
  };

  const OPT_KEY = 'ug_opt_mode_v1';
  function isOptimized() {
    try { return localStorage.getItem(OPT_KEY) === '1'; } catch (_) { return false; }
  }
  function applyOptimizedAttr(on) {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (on) document.documentElement.setAttribute('data-ug-opt', '1');
    else document.documentElement.removeAttribute('data-ug-opt');
    try { window.dispatchEvent(new CustomEvent('ug-opt-change', { detail: { on: !!on } })); } catch (_) {}
  }
  function setOptimized(on) {
    const v = !!on;
    try { localStorage.setItem(OPT_KEY, v ? '1' : '0'); } catch (_) {}
    applyOptimizedAttr(v);
    return v;
  }
  function toggleOptimized() {
    return setOptimized(!isOptimized());
  }

  function installMobileOpt() {
    applyOptimizedAttr(isOptimized());
    if (typeof document === 'undefined' || document.getElementById('ug-mobile-opt')) return;
    try {
      const st = document.createElement('style');
      st.id = 'ug-mobile-opt';
      st.textContent = `
        html, body, button, a, input, select, textarea, label, [role="button"] {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        html, body, body *:not(input):not(textarea):not([contenteditable="true"]) {
          -webkit-user-select: none;
          user-select: none;
          -webkit-touch-callout: none;
        }
        input, textarea, [contenteditable="true"] {
          -webkit-user-select: text;
          user-select: text;
          -webkit-touch-callout: default;
        }
        html[data-ug-opt="1"] .bg-orb,
        html[data-ug-opt="1"] .screen-rgb-glow,
        html[data-ug-opt="1"] #bg-fx,
        html[data-ug-opt="1"] #bg3d {
          display: none !important;
          animation: none !important;
        }
        html[data-ug-opt="1"] .bg-grid,
        html[data-ug-opt="1"] .screen-rgb-edge,
        html[data-ug-opt="1"] .brand-title,
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .card::before,
        html[data-ug-opt="1"] .card::after,
        html[data-ug-opt="1"] .pill,
        html[data-ug-opt="1"] .ug-gp-ic {
          animation: none !important;
        }
        html[data-ug-opt="1"] .brand-title {
          filter: none !important;
        }
        html[data-ug-opt="1"] .card {
          content-visibility: auto;
          contain-intrinsic-size: 240px;
        }
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .card-inner,
        html[data-ug-opt="1"] .ov,
        html[data-ug-opt="1"] #ug-modal,
        html[data-ug-opt="1"] #ug-gp-hud,
        html[data-ug-opt="1"] #ug-gp-modal,
        html[data-ug-opt="1"] .ug-gp-sheet,
        html[data-ug-opt="1"] .ug-sheet,
        html[data-ug-opt="1"] .ug-adm-banner,
        html[data-ug-opt="1"] .ug-dm-toast,
        html[data-ug-opt="1"] .header-bar,
        html[data-ug-opt="1"] .trend-card,
        html[data-ug-opt="1"] .topbar,
        html[data-ug-opt="1"] .pill,
        html[data-ug-opt="1"] .tab-btn,
        html[data-ug-opt="1"] .ug-acc-btn,
        html[data-ug-opt="1"] .search-wrap,
        html[data-ug-opt="1"] .modal,
        html[data-ug-opt="1"] .panel,
        html[data-ug-opt="1"] .hud {
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        html[data-ug-opt="1"] button,
        html[data-ug-opt="1"] a,
        html[data-ug-opt="1"] .card,
        html[data-ug-opt="1"] .ug-btn,
        html[data-ug-opt="1"] .ug-acc-btn,
        html[data-ug-opt="1"] .tab-btn,
        html[data-ug-opt="1"] .pill {
          transition-duration: 0.06s !important;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    } catch (_) {}

    // Prevent iOS Safari pinch/double-tap gesture zoom and long-press text magnifier on non-inputs
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    if (isTouch) {
      const stopGesture = (e) => { try { e.preventDefault(); } catch (_) {} };
      document.addEventListener('gesturestart', stopGesture, { passive: false });
      document.addEventListener('gesturechange', stopGesture, { passive: false });
      document.addEventListener('gestureend', stopGesture, { passive: false });
      document.addEventListener('contextmenu', (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
      }, { passive: false });
    }
  }

  // ---- Universal Fullscreen Zoomable Profile Picture Viewer ----
  let avViewerEl = null;
  function closeAvatarViewer() {
    if (!avViewerEl) return;
    avViewerEl.classList.remove('open');
    avViewerEl.setAttribute('aria-hidden', 'true');
  }

  function ensureAvatarViewer() {
    if (typeof document === 'undefined') return null;
    if (!document.getElementById('ug-av-viewer-style')) {
      const st = document.createElement('style');
      st.id = 'ug-av-viewer-style';
      st.textContent = `
        .ug-av-img, .pm-av-big img, .ug-av-big img, .ug-av-zoomable { cursor: zoom-in; }
        #ug-av-viewer {
          position: fixed; inset: 0; z-index: 2147483647;
          display: none; flex-direction: column;
          background: rgba(2, 5, 14, 0.96);
          color: #f4f7ff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          touch-action: none; user-select: none; -webkit-user-select: none;
        }
        #ug-av-viewer.open { display: flex; }
        #ug-av-viewer .ug-avv-top {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 10px;
          background: linear-gradient(180deg, rgba(6,10,22,.92), rgba(6,10,22,0));
          z-index: 2; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-name {
          font-weight: 800; font-size: 15px; color: #f4f7ff;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;
        }
        #ug-av-viewer .ug-avv-pct {
          font-size: 12px; font-weight: 800; color: #7dd3fc;
          padding: 4px 9px; border-radius: 999px;
          background: rgba(56,189,248,.14); border: 1px solid rgba(56,189,248,.4);
        }
        #ug-av-viewer .ug-avv-x {
          width: 38px; height: 38px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,.22); background: rgba(15,23,42,.85);
          color: #fff; font-size: 22px; line-height: 1; cursor: pointer;
          display: grid; place-items: center; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-stage {
          flex: 1; min-height: 0; position: relative; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          touch-action: none; cursor: grab;
        }
        #ug-av-viewer .ug-avv-stage.grabbing { cursor: grabbing; }
        #ug-av-viewer .ug-avv-img {
          max-width: min(88vw, 520px); max-height: 70vh;
          width: min(82vw, 420px); height: min(82vw, 420px);
          object-fit: cover; border-radius: 22px;
          border: 2px solid rgba(56,189,248,.45);
          box-shadow: 0 20px 60px rgba(0,0,0,.75), 0 0 36px rgba(56,189,248,.22);
          transform-origin: center center; will-change: transform;
          pointer-events: none; -webkit-user-drag: none;
        }
        #ug-av-viewer .ug-avv-bar {
          display: flex; align-items: center; justify-content: center; gap: 10px;
          padding: 12px 16px calc(16px + env(safe-area-inset-bottom, 0px));
          z-index: 2; flex-shrink: 0;
        }
        #ug-av-viewer .ug-avv-btn {
          min-width: 46px; height: 42px; padding: 0 14px; border-radius: 12px;
          border: 1px solid rgba(56,189,248,.45); background: rgba(15,23,42,.92);
          color: #e0f2fe; font-weight: 800; font-size: 16px; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        #ug-av-viewer .ug-avv-btn:active { transform: scale(.94); }
        #ug-av-viewer .ug-avv-hint {
          position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
          font-size: 11px; color: rgba(203,213,225,.65); pointer-events: none; white-space: nowrap;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    if (avViewerEl && document.body && document.body.contains(avViewerEl)) return avViewerEl;
    avViewerEl = document.createElement('div');
    avViewerEl.id = 'ug-av-viewer';
    avViewerEl.setAttribute('role', 'dialog');
    avViewerEl.setAttribute('aria-modal', 'true');
    avViewerEl.setAttribute('aria-hidden', 'true');
    avViewerEl.innerHTML = `
      <div class="ug-avv-top">
        <div class="ug-avv-name" id="ug-avv-name">Profile Picture</div>
        <span class="ug-avv-pct" id="ug-avv-pct">100%</span>
        <button type="button" class="ug-avv-x" id="ug-avv-x" aria-label="Close">&times;</button>
      </div>
      <div class="ug-avv-stage" id="ug-avv-stage">
        <img class="ug-avv-img" id="ug-avv-img" alt="Profile picture">
        <div class="ug-avv-hint">Pinch, scroll, or double-tap to zoom</div>
      </div>
      <div class="ug-avv-bar">
        <button type="button" class="ug-avv-btn" id="ug-avv-out" aria-label="Zoom out">&minus;</button>
        <button type="button" class="ug-avv-btn" id="ug-avv-rst" style="font-size:13px">Reset</button>
        <button type="button" class="ug-avv-btn" id="ug-avv-in" aria-label="Zoom in">+</button>
      </div>
    `;
    document.body.appendChild(avViewerEl);

    const stage = avViewerEl.querySelector('#ug-avv-stage');
    const img = avViewerEl.querySelector('#ug-avv-img');
    const pctEl = avViewerEl.querySelector('#ug-avv-pct');
    let scale = 1, tx = 0, ty = 0;

    function clampPan() {
      if (scale <= 1) { tx = 0; ty = 0; return; }
      const maxX = Math.max(80, (img.offsetWidth * (scale - 1)) / 2 + 40);
      const maxY = Math.max(80, (img.offsetHeight * (scale - 1)) / 2 + 40);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }
    function applyTransform() {
      clampPan();
      img.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      pctEl.textContent = Math.round(scale * 100) + '%';
    }
    function setZoom(nextScale) {
      scale = Math.max(1, Math.min(5, +nextScale || 1));
      applyTransform();
    }
    avViewerEl._resetZoom = () => { scale = 1; tx = 0; ty = 0; applyTransform(); };
    avViewerEl._setZoom = setZoom;
    avViewerEl._getZoom = () => scale;

    avViewerEl.querySelector('#ug-avv-x').onclick = closeAvatarViewer;
    avViewerEl.querySelector('#ug-avv-in').onclick = () => setZoom(scale + 0.5);
    avViewerEl.querySelector('#ug-avv-out').onclick = () => setZoom(scale - 0.5);
    avViewerEl.querySelector('#ug-avv-rst').onclick = () => avViewerEl._resetZoom();

    // Mouse wheel zoom
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      setZoom(scale + (e.deltaY < 0 ? 0.3 : -0.3));
    }, { passive: false });

    // Double-click zoom toggle on desktop
    stage.addEventListener('dblclick', (e) => {
      e.preventDefault();
      setZoom(scale > 1.2 ? 1 : 2.5);
    });

    // Mouse drag pan
    let dragging = false, dragMoved = false, sx = 0, sy = 0, stx = 0, sty = 0;
    stage.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      dragging = true; dragMoved = false; sx = e.clientX; sy = e.clientY; stx = tx; sty = ty;
      stage.classList.add('grabbing');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
      if (scale > 1) { tx = stx + dx; ty = sty + dy; applyTransform(); }
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('grabbing');
    });
    stage.addEventListener('click', (e) => {
      if (dragMoved) { dragMoved = false; return; }
      if (scale <= 1 && e.target === stage) {
        const r = img.getBoundingClientRect();
        const insideImg = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!insideImg) closeAvatarViewer();
      }
    });

    // Touch pinch-to-zoom, 1-finger pan, and double-tap zoom
    let pinchStartDist = 0, pinchStartScale = 1;
    let touchPanning = false, tsx = 0, tsy = 0, tstx = 0, tsty = 0, lastTapT = 0;
    const dist2 = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        touchPanning = false;
        pinchStartDist = dist2(e.touches[0], e.touches[1]) || 1;
        pinchStartScale = scale;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapT < 300) {
          e.preventDefault();
          lastTapT = 0;
          setZoom(scale > 1.2 ? 1 : 2.5);
          return;
        }
        lastTapT = now;
        touchPanning = true;
        tsx = e.touches[0].clientX; tsy = e.touches[0].clientY;
        tstx = tx; tsty = ty;
      }
    }, { passive: false });

    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const d = dist2(e.touches[0], e.touches[1]);
        setZoom(pinchStartScale * (d / pinchStartDist));
      } else if (e.touches.length === 1 && touchPanning && scale > 1) {
        e.preventDefault();
        tx = tstx + (e.touches[0].clientX - tsx);
        ty = tsty + (e.touches[0].clientY - tsy);
        applyTransform();
      }
    }, { passive: false });

    stage.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) pinchStartDist = 0;
      if (e.touches.length === 0) touchPanning = false;
    });

    document.addEventListener('keydown', (e) => {
      if (!avViewerEl || !avViewerEl.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeAvatarViewer(); }
      else if (e.key === '+' || e.key === '=') setZoom(scale + 0.5);
      else if (e.key === '-' || e.key === '_') setZoom(scale - 0.5);
      else if (e.key === '0') avViewerEl._resetZoom();
    });

    return avViewerEl;
  }

  function openAvatarViewer(src, name) {
    if (!src || !isSafeAvatar(src)) return false;
    const el = ensureAvatarViewer();
    if (!el) return false;
    el.querySelector('#ug-avv-img').src = src;
    el.querySelector('#ug-avv-name').textContent = (name && name !== 'Avatar' && name !== 'Profile picture') ? name : 'Profile Picture';
    el._resetZoom();
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    return true;
  }

  // Delegated tap/click on any profile picture across UltimateGames
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const img = e.target && e.target.closest && e.target.closest('img.ug-av-img, .pm-av-big img, .ug-av-big img, img.ug-av-zoomable');
      if (!img) return;
      if (img.closest('#ug-av-viewer') || img.closest('#ug-acc-btn')) return;
      const src = img.getAttribute('src') || '';
      if (!isSafeAvatar(src)) return;
      e.preventDefault();
      e.stopPropagation();
      openAvatarViewer(src, img.getAttribute('alt') || 'Profile Picture');
    }, true);
  }

  onChange(() => updateGPHud());

  if (typeof document !== 'undefined') {
    installMobileOpt();
    const boot = () => { installMobileOpt(); ensureGPHud(); setTimeout(() => { init().catch(() => {}); }, 80); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  global.UGAccount = {
    init,
    isOptimized,
    setOptimized,
    toggleOptimized,
    openAvatarViewer,
    closeAvatarViewer,
    getState,
    isAdminAccount,
    isBanned: () => !!state.banned,
    clearNotice,
    isOnline,
    getPresence,
    getCurrentActivity,
    beatPresence,
    onlineDotHtml,
    avatarHtml,
    getAvatar,
    isSafeAvatar,
    processAvatarFile,
    makePresetAvatar,
    AVATAR_PRESETS,
    dedupeProfiles,
    signInOrCreate,
    verifyAccountCode,
    adminGetVaultCode,
    updateProfileFields,
    signOut,
    onChange,
    recordPlay,
    getPlayStats: computePlayStats,
    getGameSeries,
    getLiveGamePlayers,
    onPlaysChange,
    isFollowing,
    toggleFollow,
    getFollowerCount,
    getRealFollowerCount,
    getAddedFollowerCount,
    adminAddFollowers,
    getFollowingCount,
    onFollowsChange,
    getUserGames,
    getUserGameById,
    getUserGamesByAuthor,
    getUserGameVoteStats,
    saveUserGame,
    deleteUserGame,
    voteUserGame,
    adminRateUserGame,
    adminAddUserGameVotes,
    onUserGamesChange,
    getUserGameSave,
    saveUserGameProgress,
    clearUserGameSave,
    onUserGameSaveChange,
    getGP,
    fmtGP,
    gpIconHtml,
    awardGP,
    spendGP,
    buyVipWithGP,
    adminGrantVipMonths,
    GP_STORE_PACKS,
    getGameCreateQuota,
    mountColorPicker,
    getNameColor,
    nameHtml,
    isVipActive,
    checkLevelPlayMilestones,
    LEVEL_PLAY_MILESTONES,
    adminGrantGP,
    sendGP,
    openGPModal,
    openStoreModal,
    confirmPurchase,
    extractAndCompressAudio,
    saveLevelAudio,
    loadLevelAudio,
    downloadLevelAudio,
    promptLevelAudioDownload,
    onGPChange,
    showGlobalBanner,
    playWorldBroadcastSound,
    adminTriggerEvent,
    adminStopEvent,
    previewAdminEvent,
    stopPreviewEvents,
    getActiveAdminEvents,
    ADMIN_BUILTIN_SONGS,
    ADMIN_SOUNDBOARD,
    previewMemeSound,
    adminTriggerSoundboard,
    scopedKey,
    listDeviceAccounts,
    rememberDeviceAccount,
    badgeHtml,
    esc,
    nk,
    safeName,
    isBad,
    ADMIN_NAMES,
    ONLINE_MS,
    getDb: () => db
  };

  // ---- Geometry Dash-Style Animated Sweeping Flame Aura for Rated Levels ----
  (function initRatingFireEngine() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const TIERS = {
      featured: {
        pad: 16, spikeStep: 42, maxH: 8, minH: 4, glow: 14, wisps: 0,
        cOuter: '#ffaa00', cMid: '#ffe033', cRim: '#fff59d', cCore: '#ffffff',
        softGlowOnly: true
      },
      epic: {
        pad: 22, spikeStep: 56, maxH: 13, minH: 5, glow: 12, wisps: 2,
        cOuter: '#b81dff', cMid: '#f042ff', cRim: '#ffb8ff', cCore: '#ffffff'
      },
      legendary: {
        pad: 32, spikeStep: 46, maxH: 23, minH: 9, glow: 17, wisps: 4,
        cOuter: '#0095ff', cMid: '#26e8ff', cRim: '#c4f8ff', cCore: '#ffffff'
      },
      mythic: {
        pad: 52, spikeStep: 38, maxH: 42, minH: 16, glow: 28, wisps: 9,
        mythic: true,
        cOuter: '#00c8ff', cMid: '#39ff14', cRim: '#d8ffea', cCore: '#ffffff'
      }
    };

    // 5 distinct hand-tuned animation frames for sweeping flame tongues (varied dramatic peaks!)
    const FRAME_H = [
      [1.00, 0.42, 0.82, 0.56, 0.96, 0.38, 0.88, 0.50],
      [0.58, 0.98, 0.44, 0.86, 0.48, 1.00, 0.40, 0.82],
      [0.84, 0.40, 1.00, 0.52, 0.78, 0.46, 0.96, 0.58],
      [0.46, 0.88, 0.54, 1.00, 0.42, 0.84, 0.52, 0.94],
      [0.92, 0.56, 0.74, 0.44, 1.00, 0.58, 0.80, 0.42]
    ];
    const FRAME_SWAY = [
      [ 0.32, -0.24,  0.22, -0.34,  0.28, -0.20,  0.34, -0.26],
      [-0.22,  0.34, -0.28,  0.24, -0.32,  0.28, -0.20,  0.30],
      [ 0.26, -0.30,  0.34, -0.20,  0.28, -0.34,  0.22, -0.26],
      [-0.32,  0.22, -0.26,  0.32, -0.22,  0.34, -0.30,  0.20],
      [ 0.20, -0.28,  0.28, -0.30,  0.34, -0.22,  0.26, -0.34]
    ];

    const styleEl = document.createElement('style');
    styleEl.id = 'ug-gd-fire-css';
    styleEl.textContent = `
      .gd-rated { position: relative !important; overflow: visible !important; }
      .gd-rated > .gd-fire-cv {
        position: absolute !important; pointer-events: none !important; z-index: -1 !important; display: block !important;
      }
      .gd-rated .gd-pt { display: none !important; }
      .gd-rated.gd-epic .gd-fx::before,
      .gd-rated.gd-legendary .gd-fx::before,
      .gd-rated.gd-mythic .gd-fx::before { opacity: 0.22 !important; filter: blur(6px) !important; }
    `;
    (document.head || document.documentElement).appendChild(styleEl);

    const activeMap = new Map();
    let timerId = 0;
    let frameTick = 0;

    function getTier(el) {
      if (!el || !el.classList) return '';
      if (el.classList.contains('gd-mythic')) return 'mythic';
      if (el.classList.contains('gd-legendary')) return 'legendary';
      if (el.classList.contains('gd-epic')) return 'epic';
      if (el.classList.contains('gd-featured')) return 'featured';
      return '';
    }

    // Build clockwise anchors along all 4 sides of the button
    function buildPerimeterAnchors(w, h, pad, step) {
      const pts = [];
      const inset = 3;
      const x0 = pad + inset, y0 = pad + inset;
      const bw = Math.max(24, w - inset * 2);
      const bh = Math.max(24, h - inset * 2);
      const addSide = (sx, sy, ex, ey, nx, ny, sideTag) => {
        const len = Math.hypot(ex - sx, ey - sy);
        const n = Math.max(sideTag === 'left' || sideTag === 'right' ? 2 : 5, Math.round(len / step));
        const tx = (ex - sx) / len, ty = (ey - sy) / len;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          pts.push({ x: sx + (ex - sx) * t, y: sy + (ey - sy) * t, nx, ny, tx, ty, sideTag, sideFrac: t });
        }
      };
      addSide(x0, y0, x0 + bw, y0, 0, -1, 'top');
      addSide(x0 + bw, y0, x0 + bw, y0 + bh, 1, 0, 'right');
      addSide(x0 + bw, y0 + bh, x0, y0 + bh, 0, 1, 'bottom');
      addSide(x0, y0 + bh, x0, y0, -1, 0, 'left');
      return pts;
    }

    // Stylized sweeping S-curved flame aura silhouette welded around the button
    function drawSweepingFlameAura(ctx, anchors, frameIdx, minH, maxH, scale, fillStyle, strokeStyle, strokeW, glowCol, glowBlur) {
      const n = anchors.length;
      if (n < 4) return;
      const hArr = FRAME_H[frameIdx % 5];
      const sArr = FRAME_SWAY[frameIdx % 5];

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = anchors[i];
        const b = anchors[(i + 1) % n];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const segW = Math.hypot(b.x - a.x, b.y - a.y);

        const hf = hArr[i % hArr.length];
        const sf = sArr[i % sArr.length];

        // Dramatic height profile: tallest dramatic licks on top & corners, sweeping upward on sides, snugger on bottom
        let sideMult = 0.92;
        if (a.sideTag === 'top') {
          // Higher center & corner crown peaks like GD flame aura
          const centerWave = 1.0 + 0.25 * Math.sin(a.sideFrac * Math.PI);
          sideMult = 1.18 * centerWave;
        } else if (a.sideTag === 'bottom') {
          sideMult = 0.68;
        } else {
          sideMult = 0.94;
        }

        const h = (minH + (maxH - minH) * hf) * scale * sideMult;
        // Sweep side flames upward strongly (like the reference aura!)
        const sweepUpY = (a.sideTag === 'left' || a.sideTag === 'right') ? -h * 0.58 : 0;
        const swayAmt = segW * sf;

        const tipX = mx + a.nx * h + a.tx * swayAmt;
        const tipY = my + a.ny * h + a.ty * swayAmt + sweepUpY;

        // Connected base valley slightly outside button edge (creates thick glowing aura band!)
        const basePad = Math.max(2, minH * 0.34 * scale);
        const ax = a.x + a.nx * basePad;
        const ay = a.y + a.ny * basePad;
        const bx = b.x + b.nx * basePad;
        const by = b.y + b.ny * basePad;

        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);

        // Concave S-curved anime flame lick (curves smoothly inward to a razor-sharp curling tip!)
        const c1x = ax + a.nx * (h * 0.42) + a.tx * (segW * 0.32 + swayAmt * 0.15);
        const c1y = ay + a.ny * (h * 0.42) + a.ty * (segW * 0.32 + swayAmt * 0.15) + sweepUpY * 0.3;
        const c2x = tipX - a.nx * (h * 0.22) - a.tx * (segW * 0.08);
        const c2y = tipY - a.ny * (h * 0.22) - a.ty * (segW * 0.08);

        const c3x = tipX - a.nx * (h * 0.20) + a.tx * (segW * 0.12);
        const c3y = tipY - a.ny * (h * 0.20) + a.ty * (segW * 0.12);
        const c4x = bx + b.nx * (h * 0.42) - a.tx * (segW * 0.28 - swayAmt * 0.15);
        const c4y = by + b.ny * (h * 0.42) - a.ty * (segW * 0.28 - swayAmt * 0.15) + sweepUpY * 0.3;

        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
        ctx.bezierCurveTo(c3x, c3y, c4x, c4y, bx, by);
      }
      ctx.closePath();

      if (glowBlur > 0) {
        ctx.shadowColor = glowCol;
        ctx.shadowBlur = glowBlur;
      }
      ctx.fillStyle = fillStyle;
      ctx.fill();

      if (strokeStyle && strokeW > 0) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp detached curved flame-blade wisps near corners/sides (matches reference wisps, NOT round dots!)
    function drawFlameWisps(ctx, w, h, pad, count, frameIdx, fillCol, rimCol, glowCol) {
      if (count <= 0) return;
      ctx.save();
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 10;
      for (let i = 0; i < count; i++) {
        const phase = (frameIdx + i * 2) % 5;
        const frac = (i + 0.5) / count;
        let wx, wy, ang;
        if (i % 4 === 0) {
          // Left side wisp sweeping up-left
          wx = pad - 10 - (phase * 2.2);
          wy = pad + h * (0.25 + (i % 3) * 0.28) - phase * 2.5;
          ang = -Math.PI * 0.68;
        } else if (i % 4 === 1) {
          // Right side wisp sweeping up-right
          wx = pad + w + 10 + (phase * 2.2);
          wy = pad + h * (0.25 + (i % 3) * 0.28) - phase * 2.5;
          ang = -Math.PI * 0.32;
        } else if (i % 4 === 2) {
          // Top floating lick
          wx = pad + w * (0.14 + frac * 0.72);
          wy = pad - 16 - (phase * 2.4);
          ang = -Math.PI * 0.5 + (phase % 2 === 0 ? 0.16 : -0.16);
        } else {
          // Bottom corner curl
          const leftSide = (i % 2 === 0);
          wx = leftSide ? (pad + w * 0.12) : (pad + w * 0.88);
          wy = pad + h + 11 + (phase * 1.4);
          ang = leftSide ? -Math.PI * 0.78 : -Math.PI * 0.22;
        }
        const len = 10 + (phase % 3) * 4.5;
        const wid = 3.2 + (phase % 2) * 1.4;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.65 + (phase === 2 ? 0.3 : 0.15);
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.quadraticCurveTo(0, -wid, -len * 0.55, 0);
        ctx.quadraticCurveTo(0, wid * 0.85, len, 0);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function renderInst(inst, frameIdx, mythicShift) {
      const cfg = TIERS[inst.tier];
      const pad = cfg.pad;
      const cw = inst.w + pad * 2;
      const ch = inst.h + pad * 2;
      const ctx = inst.ctx;
      ctx.clearRect(0, 0, cw, ch);

      if (cfg.softGlowOnly) {
        const pulse = 0.72 + 0.28 * Math.sin((frameIdx / 5) * Math.PI * 2);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = cfg.cMid;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = cfg.cOuter;
        ctx.shadowBlur = 16 + pulse * 6;
        ctx.strokeRect(pad - 1, pad - 1, inst.w + 2, inst.h + 2);
        ctx.restore();
        return;
      }

      if (!inst.anchors || inst.anchorsW !== inst.w || inst.anchorsH !== inst.h) {
        inst.anchors = buildPerimeterAnchors(inst.w, inst.h, pad, cfg.spikeStep);
        inst.anchorsW = inst.w;
        inst.anchorsH = inst.h;
      }

      let outerFill = cfg.cOuter, midFill = cfg.cMid, rimCol = cfg.cRim, glowCol = cfg.cMid;
      if (cfg.mythic) {
        const ang = mythicShift;
        const gx0 = cw * 0.5 + Math.cos(ang) * cw * 0.55;
        const gy0 = ch * 0.5 + Math.sin(ang) * ch * 0.55;
        const gx1 = cw - gx0, gy1 = ch - gy0;
        const gOuter = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        gOuter.addColorStop(0, '#00b4ff');
        gOuter.addColorStop(0.5, '#00e676');
        gOuter.addColorStop(1, '#00d8ff');
        outerFill = gOuter;

        const gMid = ctx.createLinearGradient(gx1, gy0, gx0, gy1);
        gMid.addColorStop(0, '#38e8ff');
        gMid.addColorStop(0.5, '#39ff14');
        gMid.addColorStop(1, '#00f0ff');
        midFill = gMid;
        glowCol = Math.sin(ang) >= 0 ? '#39ff14' : '#00e5ff';
      }

      // 1) Outer saturated glowing sweeping flame aura
      drawSweepingFlameAura(ctx, inst.anchors, frameIdx, cfg.minH, cfg.maxH, 1.0, outerFill, rimCol, 1.8, glowCol, cfg.glow);
      // 2) Vibrant mid sweeping flame silhouette (offset frame for lively dancing motion)
      drawSweepingFlameAura(ctx, inst.anchors, (frameIdx + 2) % 5, cfg.minH * 0.72, cfg.maxH * 0.76, 1.0, midFill, null, 0, glowCol, cfg.glow * 0.45);
      // 3) Blazing white-hot inner aura hugging the entire button border (iconic GD look!)
      drawSweepingFlameAura(ctx, inst.anchors, (frameIdx + 4) % 5, cfg.minH * 0.42, cfg.maxH * 0.44, 1.0, 'rgba(255,255,255,0.92)', '#ffffff', 1.4, '#ffffff', 8);
      // 4) Crisp stylized flame-blade wisps outside the corners/edges
      drawFlameWisps(ctx, inst.w, inst.h, pad, cfg.wisps, frameIdx, midFill, '#ffffff', glowCol);

      // 5) Punch out the button's interior so the card background & white text stay 100% crisp!
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      const br = Math.min(16, inst.h * 0.25);
      if (ctx.roundRect) ctx.roundRect(pad + 2, pad + 2, Math.max(4, inst.w - 4), Math.max(4, inst.h - 4), br);
      else ctx.rect(pad + 2, pad + 2, Math.max(4, inst.w - 4), Math.max(4, inst.h - 4));
      ctx.fill();
      ctx.restore();
    }

    function attach(el) {
      const tier = getTier(el);
      if (!tier) return;
      const existing = activeMap.get(el);
      if (existing && existing.tier === tier) return;
      if (existing) detach(el);

      const cfg = TIERS[tier];
      const cv = document.createElement('canvas');
      cv.className = 'gd-fire-cv';
      cv.style.position = 'absolute';
      cv.style.pointerEvents = 'none';
      cv.style.left = (-cfg.pad) + 'px';
      cv.style.top = (-cfg.pad) + 'px';
      el.insertBefore(cv, el.firstChild);

      const inst = {
        el, tier, cv, ctx: cv.getContext('2d'),
        w: 0, h: 0, anchors: null, anchorsW: 0, anchorsH: 0
      };
      activeMap.set(el, inst);
      ensureLoop();
    }

    function detach(el) {
      const inst = activeMap.get(el);
      if (!inst) return;
      try { if (inst.cv && inst.cv.parentNode) inst.cv.parentNode.removeChild(inst.cv); } catch (_) {}
      activeMap.delete(el);
    }

    function scan() {
      const nodes = document.querySelectorAll('.gd-featured, .gd-epic, .gd-legendary, .gd-mythic');
      const seen = new Set();
      for (let i = 0; i < nodes.length; i++) {
        seen.add(nodes[i]);
        attach(nodes[i]);
      }
      for (const [el] of activeMap) {
        if (!seen.has(el) || !el.isConnected) detach(el);
      }
    }

    function tickFrames() {
      if (activeMap.size === 0) {
        if (timerId) { clearInterval(timerId); timerId = 0; }
        return;
      }
      if (document.hidden) return;
      frameTick++;
      const frameIdx = frameTick % 5; // 5 distinct Geometry Dash animation frames
      const mythicShift = frameTick * 0.24;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;

      for (const [el, inst] of activeMap) {
        if (!el.isConnected) { detach(el); continue; }
        const curTier = getTier(el);
        if (curTier !== inst.tier) { attach(el); continue; }
        const rect = el.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) continue;
        if (rect.bottom < -80 || rect.top > vh + 80 || rect.right < -80 || rect.left > vw + 80) continue;

        const cfg = TIERS[inst.tier];
        const pad = cfg.pad;
        const rw = Math.min(1800, Math.round(rect.width));
        const rh = Math.min(1200, Math.round(rect.height));
        const cw = rw + pad * 2;
        const ch = rh + pad * 2;
        if (inst.w !== rw || inst.h !== rh) {
          inst.w = rw; inst.h = rh;
          inst.cv.width = cw; inst.cv.height = ch;
          inst.cv.style.width = cw + 'px';
          inst.cv.style.height = ch + 'px';
        }
        renderInst(inst, frameIdx, mythicShift);
      }
    }

    function ensureLoop() {
      if (!timerId && activeMap.size > 0) {
        tickFrames();
        timerId = setInterval(tickFrames, 115); // ~8.7 FPS crisp 5-frame GD animation
      }
    }

    function boot() {
      scan();
      let scanT = 0;
      const schedScan = () => {
        if (scanT || (typeof document !== 'undefined' && document.hidden)) return;
        scanT = setTimeout(() => { scanT = 0; scan(); }, 250);
      };
      try {
        const mo = new MutationObserver(schedScan);
        mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      } catch (_) {}
      setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        scan();
      }, 4000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  })();
})(window);
