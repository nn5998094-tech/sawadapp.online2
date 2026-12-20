(() => {
  const WALLET_KEY = 'sawad_wallet_state';
  const SESSION_KEY = 'sawad_room_session';
  const MUTE_KEY = 'sawad_mic_mute_state';

  // 0) حقن تنسيق CSS تلقائياً في الصفحة (عشان يكون كل حاجة في ملف واحد)
  function injectPatchStyles() {
    if (document.getElementById('sawad-room-patch-styles')) return;
    const style = document.createElement('style');
    style.id = 'sawad-room-patch-styles';
    style.textContent = `
      .mic-seat {
        position: relative;
      }
      .mic-seat .mute-badge.outside-avatar {
        position: absolute;
        top: -6px;
        right: -6px;
        z-index: 5;
        pointer-events: none;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectPatchStyles);
  } else {
    injectPatchStyles();
  }

  // 1) حفظ واسترجاع الرصيد (الكوينز والأرباح) ومنع التصفير
  function syncWalletBalance(newCoins, newEarnings) {
    let prev = { coins: 0, earnings: 0 };
    try {
      prev = JSON.parse(localStorage.getItem(WALLET_KEY) || '{"coins":0,"earnings":0}');
    } catch (_) {}

    const coins = typeof newCoins === 'number' && Number.isFinite(newCoins) ? newCoins : prev.coins;
    const earnings = typeof newEarnings === 'number' && Number.isFinite(newEarnings) ? newEarnings : prev.earnings;
    const state = { coins, earnings };
    localStorage.setItem(WALLET_KEY, JSON.stringify(state));

    const balanceEl = document.getElementById('walletBalance');
    if (balanceEl) balanceEl.textContent = coins.toLocaleString();
    const earningsEl = document.getElementById('walletEarnings');
    if (earningsEl) earningsEl.textContent = earnings.toLocaleString();
    return state;
  }

  // 2) حفظ حالة الروم والمكان الحالي عند عمل Refresh
  function saveRoomSession({ roomId, tab, giftModalOpen } = {}) {
    let prev = {};
    try {
      prev = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    } catch (_) {}

    const next = {
      roomId: roomId ?? prev.roomId ?? null,
      tab: tab ?? prev.tab ?? 'list',
      giftModalOpen: typeof giftModalOpen === 'boolean' ? giftModalOpen : Boolean(prev.giftModalOpen),
      scrollY: window.scrollY || 0,
      updatedAt: Date.now()
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    return next;
  }

  function restoreRoomSession(openRoomFn) {
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (_) {}
    if (!session) return;

    if (session.roomId && typeof openRoomFn === 'function') {
      openRoomFn(session.roomId, { silent: true, restoreGiftModal: session.giftModalOpen });
    }
    requestAnimationFrame(() => {
      if (typeof session.scrollY === 'number') window.scrollTo(0, session.scrollY);
    });
  }

  // 3) بناء أزرار المايكات للهدايا من الأشخاص الفعليين فقط (بدون تكرار أو أشباح)
  function renderGiftMicTargets(roomMembers = [], currentUserId, containerId = 'giftMicTargets') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const map = new Map();
    for (const m of roomMembers || []) {
      const id = m && (m.userId ?? m.uid ?? m.id);
      if (!id || m.isGhost || m.online === false) continue;
      map.set(String(id), m);
    }

    const uniqueMembers = Array.from(map.values());
    const meId = String(currentUserId ?? '');
    const me = uniqueMembers.find(m => String(m.userId ?? m.uid ?? m.id) === meId);

    const parts = ['<button type="button" class="mic-pill" data-target="all">الكل</button>'];
    if (me) parts.push(`<button type="button" class="mic-pill" data-target="${meId}">أنا</button>`);

    for (const member of uniqueMembers) {
      const id = String(member.userId ?? member.uid ?? member.id);
      if (id === meId) continue;
      const micNum = member.micNumber ?? member.seatIndex ?? '';
      const label = member.name || member.username || `مستخدم ${id}`;
      parts.push(
        `<button type="button" class="mic-pill" data-target="${id}" title="${label}"><span>${micNum !== '' ? micNum : '🎤'}</span></button>`
      );
    }

    const nextHtml = parts.join('');
    if (container.dataset.lastHtml !== nextHtml) {
      container.innerHTML = nextHtml;
      container.dataset.lastHtml = nextHtml;
    }
  }

  // 4) تفويض الأحداث للهدايا (يمنع التعليق وتراكم Listeners)
  function bindGiftDelegation({ targetsContainerId = 'giftMicTargets', giftsContainerId = 'giftsGrid', onSelectTarget, onSendGift }) {
    const targetsEl = document.getElementById(targetsContainerId);
    if (targetsEl && !targetsEl.dataset.bound) {
      targetsEl.dataset.bound = '1';
      targetsEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-target]');
        if (!btn) return;
        targetsEl.querySelectorAll('.mic-pill.active').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
        if (typeof onSelectTarget === 'function') onSelectTarget(btn.dataset.target);
      });
    }

    const giftsEl = document.getElementById(giftsContainerId);
    if (giftsEl && !giftsEl.dataset.bound) {
      giftsEl.dataset.bound = '1';
      giftsEl.addEventListener('click', e => {
        const card = e.target.closest('[data-gift-id]');
        if (!card) return;
        if (typeof onSendGift === 'function') onSendGift(card.dataset.giftId);
      });
    }
  }

  // 5) الميوت: حفظ الحالة وتوحيد مكان الأيقونة خارج الصورة للجميع
  function applyMuteBadgeOutsideAvatar(userId, muted) {
    const seat = document.querySelector(`[data-seat-user-id="${String(userId)}"]`);
    if (!seat) return;

    seat.classList.toggle('is-muted', muted);
    seat.querySelectorAll('.avatar-wrap .mute-badge, .avatar .mute-badge').forEach(el => el.remove());

    let badge = seat.querySelector(':scope > .mute-badge');
    if (muted) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'mute-badge outside-avatar';
        badge.setAttribute('aria-label', 'muted');
        badge.textContent = '🔇';
        seat.appendChild(badge);
      }
    } else if (badge) {
      badge.remove();
    }
  }

  function setUserMuteState(userId, muted, syncRemoteFn) {
    const id = String(userId);
    let states = {};
    try {
      states = JSON.parse(localStorage.getItem(MUTE_KEY) || '{}');
    } catch (_) {}

    states[id] = Boolean(muted);
    localStorage.setItem(MUTE_KEY, JSON.stringify(states));
    applyMuteBadgeOutsideAvatar(id, Boolean(muted));
    if (typeof syncRemoteFn === 'function') syncRemoteFn(id, Boolean(muted));
  }

  // 6) تحديث الرصيد لحظياً عند إرسال هدية بدون إعادة بناء الروم
  function applyOptimisticGiftWallet(giftCost, receiverShare = 0) {
    let prev = { coins: 0, earnings: 0 };
    try {
      prev = JSON.parse(localStorage.getItem(WALLET_KEY) || '{"coins":0,"earnings":0}');
    } catch (_) {}

    return syncWalletBalance(
      Math.max(0, (Number(prev.coins) || 0) - (Number(giftCost) || 0)),
      (Number(prev.earnings) || 0) + (Number(receiverShare) || 0)
    );
  }

  window.SawadRoomPatch = {
    syncWalletBalance,
    saveRoomSession,
    restoreRoomSession,
    renderGiftMicTargets,
    bindGiftDelegation,
    setUserMuteState,
    applyMuteBadgeOutsideAvatar,
    applyOptimisticGiftWallet
  };

  window.addEventListener('beforeunload', () => saveRoomSession());
})();
