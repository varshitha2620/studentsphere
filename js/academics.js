// js/academics.js — Editorial QuestKeeper RPG + StudentSphere MySQL/TiDB CRUD

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  const userId = user.user_id || 1;
  const RPG_STORAGE_KEY = `studentsphere_rpg_${userId}`;

  let subjects = [];
  let assignments = [];
  let schedules = [];
  let audioCtx = null;

  const defaultRpgState = {
    hp: 100,
    maxHp: 100,
    gold: 80,
    xp: 0,
    level: 1,
    soundEnabled: true,
    ownedUpgrades: {
      goldenShield: false,
      dragonCrown: false,
      phoenixFeather: false
    }
  };

  let rpgState = { ...defaultRpgState };
  try {
    const saved = JSON.parse(localStorage.getItem(RPG_STORAGE_KEY) || 'null');
    if (saved) {
      rpgState = {
        ...defaultRpgState,
        ...saved,
        ownedUpgrades: { ...defaultRpgState.ownedUpgrades, ...(saved.ownedUpgrades || {}) }
      };
    }
  } catch (e) { /* use defaults */ }

  function saveRpgState() {
    localStorage.setItem(RPG_STORAGE_KEY, JSON.stringify(rpgState));
  }

  const shopCatalog = [
    { id: 'potion_small', name: 'Berry Meadow Potion', icon: '🧪', cost: 25, type: 'consumable', desc: 'Instantly restores +30 HP to your hero.' },
    { id: 'potion_full', name: 'Royal Honey Elixir', icon: '🍯', cost: 45, type: 'consumable', desc: 'Restores your hero back to 100% Max HP.' },
    { id: 'goldenShield', name: 'Aegis Sun Shield', icon: '🛡️', cost: 90, type: 'upgrade', desc: 'Permanent: Cuts all overdue deadline damage in half!' },
    { id: 'dragonCrown', name: 'Sunfire Dragon Crown', icon: '👑', cost: 120, type: 'upgrade', desc: 'Permanent: +25% bonus Gold & XP + equips a Royal Crown!' },
    { id: 'phoenixFeather', name: 'Phoenix Plume Charm', icon: '🪶', cost: 100, type: 'upgrade', desc: 'Auto-revives your hero with 60 HP if health ever hits 0!' }
  ];

  // Existing CRUD DOM elements
  const subjectForm = document.getElementById('subjectForm');
  const subjectIdInput = document.getElementById('subjectId');
  const subjectNameInput = document.getElementById('subjectName');
  const facultyNameInput = document.getElementById('facultyName');
  const subjectBtn = document.getElementById('subjectBtn');
  const subjectCancelBtn = document.getElementById('subjectCancel');
  const subjectBody = document.getElementById('subjectBody');

  const assignmentForm = document.getElementById('assignmentForm');
  const asgTitleInput = document.getElementById('asgTitle');
  const asgSubjectSelect = document.getElementById('asgSubject');
  const asgDueInput = document.getElementById('asgDue');
  const asgDescInput = document.getElementById('asgDesc');
  const asgSearch = document.getElementById('asgSearch');
  const asgFilter = document.getElementById('asgFilter');
  const asgBody = document.getElementById('asgBody');

  const scheduleForm = document.getElementById('scheduleForm');
  const schActivityInput = document.getElementById('schActivity');
  const schDateInput = document.getElementById('schDate');
  const schStartInput = document.getElementById('schStart');
  const schEndInput = document.getElementById('schEnd');
  const schBody = document.getElementById('schBody');

  // RPG DOM elements
  const heroStageCard = document.getElementById('hero-stage-card');
  const heroAnimator = document.getElementById('hero-animator');
  const heroSpeech = document.getElementById('hero-speech');
  const heroSweatGroup = document.getElementById('hero-sweat-group');
  const heroGhost = document.getElementById('hero-ghost');
  const heroScuffs = document.getElementById('hero-scuffs');
  const heroBandage = document.getElementById('hero-bandage');
  const heroCrown = document.getElementById('hero-crown');
  const heroSwordArm = document.getElementById('hero-sword-arm');
  const heroShieldArm = document.getElementById('hero-shield-arm');
  const koOverlay = document.getElementById('ko-overlay');
  const damageFlash = document.getElementById('damage-flash');
  const floatingCombatText = document.getElementById('floating-combat-text');

  const faceVigorous = document.getElementById('face-vigorous');
  const faceFatigued = document.getElementById('face-fatigued');
  const faceCritical = document.getElementById('face-critical');
  const faceKo = document.getElementById('face-ko');

  const conditionDot = document.getElementById('condition-dot');
  const conditionText = document.getElementById('condition-text');
  const hpNumericText = document.getElementById('hp-numeric-text');
  const hpBarFill = document.getElementById('hp-bar-fill');
  const xpNumericText = document.getElementById('xp-numeric-text');
  const xpBarFill = document.getElementById('xp-bar-fill');
  const hudGold = document.getElementById('hud-gold');
  const hudLevel = document.getElementById('hud-level');
  const activeCountEl = document.getElementById('active-count');
  const completedCountEl = document.getElementById('completed-count');
  const questListEl = document.getElementById('quest-list');
  const emptyQuestsState = document.getElementById('empty-quests-state');
  const shopItemsGrid = document.getElementById('shop-items-grid');
  const shopGoldReadout = document.getElementById('shop-gold-readout');
  const equippedBadges = document.getElementById('equipped-badges');

  // ==========================================
  // RPG AUDIO & FEEDBACK
  // ==========================================
  function playSound(kind) {
    if (!rpgState.soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (kind === 'victory') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        osc.frequency.setValueAtTime(1046.5, now + 0.24);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.46);
      } else if (kind === 'hurt') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (kind === 'heal') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (kind === 'ko') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.linearRampToValueAtTime(110, now + 0.6);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
        osc.start(now);
        osc.stop(now + 0.64);
      }
    } catch (e) { /* ignore autoplay restrictions */ }
  }

  let toastTimer = null;
  function showToast(msg) {
    const banner = document.getElementById('toast-banner');
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => banner.classList.remove('show'), 2500);
  }

  function spawnCombatPopup(text, colorHex) {
    const el = document.createElement('div');
    el.textContent = text;
    el.className = 'combat-popup-tag';
    el.style.color = colorHex || '#1f1c18';
    floatingCombatText.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = 'translate(-50%, -44px) scale(1.06)';
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 750);
  }

  function damageHero(rawAmount, reasonText) {
    if (rpgState.hp <= 0) return;
    const actualDamage = rpgState.ownedUpgrades.goldenShield
      ? Math.max(1, Math.ceil(rawAmount * 0.5))
      : rawAmount;

    rpgState.hp = Math.max(0, rpgState.hp - actualDamage);
    heroStageCard.classList.remove('shake-stage');
    void heroStageCard.offsetWidth;
    heroStageCard.classList.add('shake-stage');

    damageFlash.style.background = 'rgba(184, 74, 57, 0.35)';
    setTimeout(() => { damageFlash.style.background = 'rgba(184, 74, 57, 0)'; }, 220);

    spawnCombatPopup(`-${actualDamage} HP`, '#b84a39');
    if (reasonText) heroSpeech.textContent = reasonText;

    if (rpgState.hp === 0 && rpgState.ownedUpgrades.phoenixFeather) {
      rpgState.ownedUpgrades.phoenixFeather = false;
      rpgState.hp = 60;
      playSound('heal');
      showToast('🪶 Phoenix Plume activated! Auto-revived with 60 HP!');
      spawnCombatPopup('+60 HP PHOENIX!', '#2e7d5b');
      heroSpeech.textContent = 'Risen from the ashes!';
    } else if (rpgState.hp === 0) {
      playSound('ko');
    } else {
      playSound('hurt');
    }

    saveRpgState();
    updateHeroVisualState();
  }

  function healHero(amount) {
    if (rpgState.hp <= 0) return;
    const before = rpgState.hp;
    rpgState.hp = Math.min(rpgState.maxHp, rpgState.hp + amount);
    const gained = rpgState.hp - before;
    if (gained > 0) spawnCombatPopup(`+${gained} HP`, '#2e7d5b');
    saveRpgState();
    updateHeroVisualState();
  }

  function grantXp(amount) {
    rpgState.xp += amount;
    const xpNeeded = rpgState.level * 100;
    if (rpgState.xp >= xpNeeded) {
      rpgState.xp -= xpNeeded;
      rpgState.level += 1;
      rpgState.hp = rpgState.maxHp;
      showToast(`🎉 LEVEL UP! Welcome to Level ${rpgState.level} (Full HP Restored)!`);
      spawnCombatPopup(`LEVEL ${rpgState.level}!`, '#6b4c9a');
    }
    saveRpgState();
  }

  function updateHeroVisualState() {
    const hp = rpgState.hp;
    const pct = Math.round((hp / rpgState.maxHp) * 100);

    hpNumericText.textContent = `${hp} / ${rpgState.maxHp} HP`;
    hpBarFill.style.width = `${pct}%`;

    faceVigorous.classList.add('hidden-el');
    faceFatigued.classList.add('hidden-el');
    faceCritical.classList.add('hidden-el');
    faceKo.classList.add('hidden-el');
    heroSweatGroup.classList.add('hidden-el');
    heroGhost.classList.add('hidden-el');
    heroScuffs.classList.add('hidden-el');
    heroBandage.classList.add('hidden-el');
    heroCrown.classList.toggle('hidden-el', !rpgState.ownedUpgrades.dragonCrown);

    heroAnimator.classList.remove('hero-state-vigorous', 'hero-state-fatigued', 'hero-state-critical', 'hero-state-ko');
    hpBarFill.classList.remove('fatigued', 'critical');
    conditionDot.classList.remove('fatigued', 'critical', 'ko');

    if (hp >= 75) {
      hpNumericText.style.color = '#2e7d5b';
      conditionText.textContent = 'VIGOROUS & READY';
      faceVigorous.classList.remove('hidden-el');
      heroAnimator.classList.add('hero-state-vigorous');
      heroSwordArm.setAttribute('transform', 'rotate(0 124 96)');
      heroShieldArm.setAttribute('transform', 'rotate(0 56 96)');
      koOverlay.classList.add('hidden-el');
    } else if (hp >= 40) {
      hpBarFill.classList.add('fatigued');
      conditionDot.classList.add('fatigued');
      hpNumericText.style.color = '#b57b2a';
      conditionText.textContent = 'FATIGUED & SWEATING';
      faceFatigued.classList.remove('hidden-el');
      heroSweatGroup.classList.remove('hidden-el');
      heroScuffs.classList.remove('hidden-el');
      heroAnimator.classList.add('hero-state-fatigued');
      heroSwordArm.setAttribute('transform', 'rotate(16 124 96)');
      heroShieldArm.setAttribute('transform', 'rotate(-10 56 96)');
      koOverlay.classList.add('hidden-el');
    } else if (hp >= 1) {
      hpBarFill.classList.add('critical');
      conditionDot.classList.add('critical');
      hpNumericText.style.color = '#b84a39';
      conditionText.textContent = 'CRITICALLY WOUNDED!';
      faceCritical.classList.remove('hidden-el');
      heroSweatGroup.classList.remove('hidden-el');
      heroScuffs.classList.remove('hidden-el');
      heroBandage.classList.remove('hidden-el');
      heroAnimator.classList.add('hero-state-critical');
      heroSwordArm.setAttribute('transform', 'rotate(34 124 96)');
      heroShieldArm.setAttribute('transform', 'rotate(-22 56 96)');
      koOverlay.classList.add('hidden-el');
    } else {
      hpBarFill.classList.add('critical');
      conditionDot.classList.add('ko');
      hpNumericText.style.color = '#b84a39';
      conditionText.textContent = 'DEFEATED (0 HP)';
      faceKo.classList.remove('hidden-el');
      heroGhost.classList.remove('hidden-el');
      heroScuffs.classList.remove('hidden-el');
      heroBandage.classList.remove('hidden-el');
      heroAnimator.classList.add('hero-state-ko');
      heroSpeech.textContent = 'X_X Overdue tasks drained me...';
      koOverlay.classList.remove('hidden-el');
    }

    hudGold.textContent = rpgState.gold;
    shopGoldReadout.textContent = rpgState.gold;
    hudLevel.textContent = rpgState.level;
    const xpTarget = rpgState.level * 100;
    xpNumericText.textContent = `${rpgState.xp} / ${xpTarget} XP`;
    xpBarFill.style.width = `${Math.min(100, (rpgState.xp / xpTarget) * 100)}%`;

    const pendingCount = assignments.filter(a => a.status !== 'Completed').length;
    const completedCount = assignments.filter(a => a.status === 'Completed').length;
    activeCountEl.textContent = pendingCount;
    completedCountEl.textContent = completedCount;

    const badges = [];
    if (rpgState.ownedUpgrades.goldenShield) badges.push({ icon: '🛡️', title: 'Aegis Shield (50% Dmg Reduction)' });
    if (rpgState.ownedUpgrades.dragonCrown) badges.push({ icon: '👑', title: 'Dragon Crown (+25% Rewards)' });
    if (rpgState.ownedUpgrades.phoenixFeather) badges.push({ icon: '🪶', title: 'Phoenix Plume (Auto-Revive Ready)' });
    equippedBadges.innerHTML = badges.map(b => `<span title="${b.title}" class="gear-badge">${b.icon}</span>`).join('');
  }

  function renderQuestBoard() {
    const pending = assignments.filter(a => a.status !== 'Completed');
    activeCountEl.textContent = pending.length;
    completedCountEl.textContent = assignments.filter(a => a.status === 'Completed').length;

    if (pending.length === 0) {
      questListEl.innerHTML = '';
      emptyQuestsState.classList.remove('hidden-el');
      return;
    }

    emptyQuestsState.classList.add('hidden-el');
    const now = new Date();

    questListEl.innerHTML = pending.map(asg => {
      const dueStr = String(asg.due_date).split('T')[0];
      const dueEnd = new Date(`${dueStr}T23:59:59`);
      const diffMs = dueEnd - now;
      const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      let timeLabel = `${daysLeft}d left`;
      let barPct = 78;
      let barColor = '#2e7d5b';
      let dueColor = '#1f1c18';
      let isUrgent = false;
      let urgencyTag = '';

      if (diffMs <= 0) {
        timeLabel = 'OVERDUE';
        barPct = 100;
        barColor = '#b84a39';
        dueColor = '#b84a39';
        isUrgent = true;
        urgencyTag = `<span class="quest-urgent-tag">🔥 OVERDUE</span>`;
      } else if (hoursLeft <= 24) {
        timeLabel = `${Math.max(1, hoursLeft)}h left`;
        barPct = 28;
        barColor = '#b84a39';
        dueColor = '#b84a39';
        isUrgent = true;
        urgencyTag = `<span class="quest-urgent-tag">⚡ DUE SOON</span>`;
      } else if (daysLeft <= 3) {
        barPct = 52;
        barColor = '#c47a27';
        dueColor = '#c47a27';
      }

      return `
        <article class="quest-item-card ${isUrgent ? 'urgent' : ''}">
          <div class="quest-card-top">
            <div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                <span class="quest-subject-tag">📚 ${escapeHtml(asg.subject_name || 'General Quest')}</span>
                ${urgencyTag}
              </div>
              <h3 class="quest-title">${escapeHtml(asg.title)}</h3>
              ${asg.description ? `<p style="font-size:0.8rem; color:var(--ss-muted); margin:0;">${escapeHtml(asg.description)}</p>` : ''}
            </div>

            <div class="quest-due-box">
              <div style="font-size:0.66rem; font-weight:700; text-transform:uppercase; color:var(--ss-muted);">DUE ${escapeHtml(dueStr)}</div>
              <div style="font-size:0.95rem; font-weight:800; color:${dueColor};">${timeLabel}</div>
            </div>
          </div>

          <div class="quest-progress-track">
            <div class="quest-progress-fill" style="width:${barPct}%; background:${barColor};"></div>
          </div>

          <div class="quest-card-footer">
            <div class="reward-chips">
              <span class="reward-chip">+35 Gold</span>
              <span class="reward-chip">+45 XP</span>
              <span class="reward-chip hp">+12 HP</span>
            </div>

            <button type="button" onclick="completeQuestAssignment(${asg.assignment_id})" ${rpgState.hp <= 0 ? 'disabled' : ''} class="rpg-btn sage-btn">
              ✓ Complete Quest
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  window.completeQuestAssignment = async function (assignmentId) {
    if (rpgState.hp <= 0) {
      showToast('Revive your hero first before completing quests!');
      return;
    }

    await fetch(`${API_BASE}/assignments/${assignmentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' })
    });

    const multiplier = rpgState.ownedUpgrades.dragonCrown ? 1.25 : 1;
    const earnedGold = Math.round(35 * multiplier);
    const earnedXp = Math.round(45 * multiplier);

    rpgState.gold += earnedGold;
    healHero(12);
    grantXp(earnedXp);
    saveRpgState();

    playSound('victory');
    heroSpeech.textContent = `Quest Victory! +${earnedGold} Gold!`;

    heroAnimator.classList.remove('animate-victory-leap');
    void heroAnimator.offsetWidth;
    heroAnimator.classList.add('animate-victory-leap');
    heroSwordArm.setAttribute('transform', 'rotate(-45 124 96)');
    setTimeout(() => updateHeroVisualState(), 680);

    spawnCombatPopup(`+${earnedGold} Gold • +${earnedXp} XP`, '#9c6b32');
    showToast(`🏆 Assignment Completed! +${earnedGold} Gold, +${earnedXp} XP & +12 HP!`);

    await loadAssignments();
    renderShop();
  };

  function renderShop() {
    shopGoldReadout.textContent = rpgState.gold;
    shopItemsGrid.innerHTML = shopCatalog.map(item => {
      const isOwned = item.type === 'upgrade' && rpgState.ownedUpgrades[item.id];
      const canAfford = rpgState.gold >= item.cost;
      let btnLabel = `Buy (${item.cost} Gold)`;
      if (isOwned) btnLabel = '✓ Equipped';
      else if (item.type === 'consumable' && rpgState.hp >= rpgState.maxHp) btnLabel = 'HP Full';

      const disabled = isOwned || !canAfford || (item.type === 'consumable' && rpgState.hp >= rpgState.maxHp);

      return `
        <div class="shop-card">
          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
              <span style="font-size:1.5rem;">${item.icon}</span>
              <span class="quest-subject-tag">${item.type === 'upgrade' ? 'Gear Upgrade' : 'Healing Item'}</span>
            </div>
            <h4 style="font-family:'Playfair Display',serif; margin:0 0 4px; font-size:1rem;">${item.name}</h4>
            <p style="font-size:0.78rem; color:var(--ss-muted); margin:0;">${item.desc}</p>
          </div>
          <button type="button" onclick="buyShopItem('${item.id}')" ${disabled ? 'disabled' : ''}
            class="rpg-btn ${isOwned ? 'ghost-pill' : 'gold-btn'}" style="width:100%;">
            ${btnLabel}
          </button>
        </div>
      `;
    }).join('');
  }

  window.buyShopItem = function (itemId) {
    const item = shopCatalog.find(i => i.id === itemId);
    if (!item || rpgState.gold < item.cost) return;

    if (item.type === 'upgrade') {
      if (rpgState.ownedUpgrades[item.id]) return;
      rpgState.gold -= item.cost;
      rpgState.ownedUpgrades[item.id] = true;
      playSound('victory');
      showToast(`✨ Equipped ${item.name}!`);
      heroSpeech.textContent = `Equipped ${item.name}!`;
    } else if (item.id === 'potion_small') {
      if (rpgState.hp <= 0) return showToast('Use the Revive button on the hero card first!');
      rpgState.gold -= item.cost;
      playSound('heal');
      healHero(30);
      showToast('🧪 Drank Berry Meadow Potion (+30 HP)!');
    } else if (item.id === 'potion_full') {
      if (rpgState.hp <= 0) return showToast('Use the Revive button on the hero card first!');
      rpgState.gold -= item.cost;
      playSound('heal');
      healHero(100);
      showToast('🍯 Drank Royal Honey Elixir (Full HP)!');
    }

    saveRpgState();
    renderShop();
    updateHeroVisualState();
  };

  // RPG Event Listeners
  document.getElementById('btn-test-pressure').addEventListener('click', () => {
    damageHero(20, 'Ouch! Deadline pressure!');
    renderQuestBoard();
  });

  document.getElementById('btn-revive-gold').addEventListener('click', () => {
    if (rpgState.gold < 50) return showToast('Not enough Gold! Use "Rest at Camp" below.');
    rpgState.gold -= 50;
    rpgState.hp = 100;
    saveRpgState();
    playSound('heal');
    heroSpeech.textContent = 'Fully revived & ready!';
    showToast('✨ Hero revived to 100 HP!');
    renderQuestBoard();
    renderShop();
    updateHeroVisualState();
  });

  document.getElementById('btn-revive-free').addEventListener('click', () => {
    rpgState.hp = 50;
    saveRpgState();
    playSound('heal');
    heroSpeech.textContent = 'Rested up! Back in action!';
    showToast('🏕️ Hero rested at camp (50 HP)!');
    renderQuestBoard();
    renderShop();
    updateHeroVisualState();
  });

  const tabQuests = document.getElementById('tab-quests');
  const tabShop = document.getElementById('tab-shop');
  const viewQuests = document.getElementById('view-quests');
  const viewShop = document.getElementById('view-shop');

  tabQuests.addEventListener('click', () => {
    tabQuests.classList.add('active');
    tabShop.classList.remove('active');
    viewQuests.classList.remove('hidden-el');
    viewShop.classList.add('hidden-el');
  });

  tabShop.addEventListener('click', () => {
    tabShop.classList.add('active');
    tabQuests.classList.remove('active');
    viewShop.classList.remove('hidden-el');
    viewQuests.classList.add('hidden-el');
    renderShop();
  });

  document.getElementById('btn-sound-toggle').addEventListener('click', () => {
    rpgState.soundEnabled = !rpgState.soundEnabled;
    saveRpgState();
    document.getElementById('sound-icon-label').textContent = rpgState.soundEnabled ? '🔊' : '🔇';
  });

  // ==========================================
  // 1. SUBJECTS (MySQL API)
  // ==========================================
  async function loadSubjects() {
    const res = await fetch(`${API_BASE}/subjects/${userId}`);
    subjects = await res.json();
    renderSubjects();
  }

  function renderSubjects() {
    subjectBody.innerHTML = '';
    if (subjects.length === 0) {
      subjectBody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#7c715e;">No subjects added yet.</td></tr>`;
      populateSubjectDropdown();
      return;
    }

    subjects.forEach((subj) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(subj.subject_name)}</strong></td>
        <td>${escapeHtml(subj.faculty_name || '—')}</td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; margin-right: 4px;" onclick="editSubject(${subj.subject_id})">Edit</button>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteSubject(${subj.subject_id})">Delete</button>
        </td>
      `;
      subjectBody.appendChild(tr);
    });

    populateSubjectDropdown();
  }

  function populateSubjectDropdown() {
    if (!asgSubjectSelect) return;
    const currentVal = asgSubjectSelect.value;
    asgSubjectSelect.innerHTML = '<option value="">Select subject</option>';
    subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.subject_id;
      opt.textContent = s.subject_name;
      asgSubjectSelect.appendChild(opt);
    });
    if (currentVal) asgSubjectSelect.value = currentVal;
  }

  subjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subject_name = subjectNameInput.value.trim();
    const faculty_name = facultyNameInput.value.trim();
    const editId = subjectIdInput.value;
    if (!subject_name) return;

    if (editId) {
      await fetch(`${API_BASE}/subjects/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject_name, faculty_name })
      });
      resetSubjectForm();
    } else {
      await fetch(`${API_BASE}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, subject_name, faculty_name })
      });
      subjectForm.reset();
    }

    await loadSubjects();
  });

  window.editSubject = function (id) {
    const subj = subjects.find((s) => s.subject_id === id);
    if (!subj) return;
    subjectIdInput.value = subj.subject_id;
    subjectNameInput.value = subj.subject_name;
    facultyNameInput.value = subj.faculty_name || '';
    subjectBtn.textContent = 'Update Subject';
    subjectCancelBtn.hidden = false;
  };

  subjectCancelBtn.addEventListener('click', resetSubjectForm);

  function resetSubjectForm() {
    subjectIdInput.value = '';
    subjectForm.reset();
    subjectBtn.textContent = 'Add Subject';
    subjectCancelBtn.hidden = true;
  }

  window.deleteSubject = async function (id) {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    await fetch(`${API_BASE}/subjects/${id}`, { method: 'DELETE' });
    await loadSubjects();
    await loadAssignments();
  };

  // ==========================================
  // 2. ASSIGNMENTS (MySQL API + Quest Arena Sync)
  // ==========================================
  async function loadAssignments() {
    const res = await fetch(`${API_BASE}/assignments/${userId}`);
    assignments = await res.json();
    renderAssignments();
    renderQuestBoard();
    updateHeroVisualState();
  }

  function renderAssignments() {
    asgBody.innerHTML = '';
    const searchTerm = (asgSearch.value || '').toLowerCase().trim();
    const filterStatus = asgFilter.value;

    const filtered = assignments.filter((a) => {
      const matchesSearch = a.title.toLowerCase().includes(searchTerm) ||
        (a.description && a.description.toLowerCase().includes(searchTerm));
      const matchesFilter = !filterStatus || a.status === filterStatus;
      return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
      asgBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#7c715e;">No assignments found.</td></tr>`;
      return;
    }

    filtered.forEach((asg) => {
      const tr = document.createElement('tr');
      const isCompleted = asg.status === 'Completed';
      const badgeClass = isCompleted ? 'badge-completed' : 'badge-pending';
      const dueStr = String(asg.due_date).split('T')[0];

      tr.innerHTML = `
        <td>
          <strong>${escapeHtml(asg.title)}</strong>
          ${asg.description ? `<div style="font-size:0.78rem; color:#7c715e;">${escapeHtml(asg.description)}</div>` : ''}
        </td>
        <td>${escapeHtml(asg.subject_name || '—')}</td>
        <td>${escapeHtml(dueStr)}</td>
        <td><span class="badge ${badgeClass}">${asg.status}</span></td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; margin-right: 4px;" onclick="toggleAssignmentStatus(${asg.assignment_id}, '${asg.status}')">
            ${isCompleted ? 'Mark Pending' : 'Mark Done'}
          </button>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteAssignment(${asg.assignment_id})">
            Delete
          </button>
        </td>
      `;
      asgBody.appendChild(tr);
    });
  }

  assignmentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = asgTitleInput.value.trim();
    const subject_id = asgSubjectSelect.value || null;
    const due_date = asgDueInput.value;
    const description = asgDescInput.value.trim();
    if (!title || !due_date) return;

    await fetch(`${API_BASE}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, subject_id, title, description, due_date })
    });

    assignmentForm.reset();
    showToast(`⚔️ New Assignment Quest Posted: "${title}"!`);
    if (rpgState.hp > 0) heroSpeech.textContent = 'New quest accepted!';
    await loadAssignments();
  });

  window.toggleAssignmentStatus = async function (id, currentStatus) {
    if (currentStatus !== 'Completed') {
      return window.completeQuestAssignment(id);
    }
    await fetch(`${API_BASE}/assignments/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Pending' })
    });
    await loadAssignments();
  };

  window.deleteAssignment = async function (id) {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    await fetch(`${API_BASE}/assignments/${id}`, { method: 'DELETE' });
    await loadAssignments();
  };

  if (asgSearch) asgSearch.addEventListener('input', renderAssignments);
  if (asgFilter) asgFilter.addEventListener('change', renderAssignments);

  // ==========================================
  // 3. STUDY SCHEDULE (MySQL API)
  // ==========================================
  async function loadSchedules() {
    const res = await fetch(`${API_BASE}/schedules/${userId}`);
    schedules = await res.json();
    renderSchedules();
  }

  function renderSchedules() {
    schBody.innerHTML = '';
    if (schedules.length === 0) {
      schBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#7c715e;">No study activities scheduled.</td></tr>`;
      return;
    }

    schedules.forEach((sch) => {
      const tr = document.createElement('tr');
      const dateStr = String(sch.study_date).split('T')[0];
      const startStr = String(sch.start_time).slice(0, 5);
      const endStr = String(sch.end_time).slice(0, 5);

      tr.innerHTML = `
        <td><strong>${escapeHtml(sch.activity_name)}</strong></td>
        <td>${escapeHtml(dateStr)}</td>
        <td>${escapeHtml(startStr)} - ${escapeHtml(endStr)}</td>
        <td>
          <button class="btn ghost" style="padding: 5px 12px; font-size: 0.78rem; color: #a96346;" onclick="deleteSchedule(${sch.schedule_id})">
            Delete
          </button>
        </td>
      `;
      schBody.appendChild(tr);
    });
  }

  scheduleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const activity_name = schActivityInput.value.trim();
    const study_date = schDateInput.value;
    const start_time = schStartInput.value;
    const end_time = schEndInput.value;
    if (!activity_name || !study_date || !start_time || !end_time) return;

    await fetch(`${API_BASE}/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, activity_name, study_date, start_time, end_time })
    });

    scheduleForm.reset();
    await loadSchedules();
  });

  window.deleteSchedule = async function (id) {
    if (!confirm('Are you sure you want to delete this scheduled session?')) return;
    await fetch(`${API_BASE}/schedules/${id}`, { method: 'DELETE' });
    await loadSchedules();
  };

  // Initial Load from MySQL & RPG UI Sync
  updateHeroVisualState();
  renderShop();
  loadSubjects();
  loadAssignments();
  loadSchedules();
});