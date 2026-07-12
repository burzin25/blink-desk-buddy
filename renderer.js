(() => {
  // ---------- helpers ----------
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2,'0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const keyFor = d => `blink:day:${dstr(d)}`;
  const sameDay = (a,b) => a.toDateString() === b.toDateString();
  const fmt = d => d.toLocaleDateString(undefined,{weekday:'long', month:'long', day:'numeric', year:'numeric'});

  // ---------- persistence (local, instant, offline) ----------
  const load = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch(e){ return null; } };
  const save = (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){ console.error(e); } };

  // ---------- state ----------
  let profile = null;
  let viewDate = new Date();
  let day = { tasks: [], rems: [] };
  const saveDay = () => save(keyFor(viewDate), day);

  // ---------- eye ----------
  const eye = $('eye'), iris = $('iris'), eyeWrap = $('eyeWrap');
  let mood = 'idle', lastActivity = Date.now();

  document.addEventListener('mousemove', e => {
    lastActivity = Date.now();
    const r = eye.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2);
    const dist = Math.min(1, Math.hypot(dx,dy)/260);
    const ang = Math.atan2(dy,dx);
    iris.style.transform = `translate(calc(-50% + ${Math.cos(ang)*24*dist}px), calc(-50% + ${Math.sin(ang)*13*dist}px))`;
  });
  document.addEventListener('keydown', () => lastActivity = Date.now());

  function setMood(m){
    mood = m;
    eye.className = 'eye' + (m !== 'idle' ? ' ' + m : '');
    eyeWrap.classList.toggle('mad', m === 'alarmed' || m === 'angry');
  }
  (function blinkLoop(){
    setTimeout(() => {
      if (mood === 'idle' || mood === 'focused'){
        eye.classList.add('blinking');
        setTimeout(() => eye.classList.remove('blinking'), 180);
      }
      blinkLoop();
    }, 2200 + Math.random()*3500);
  })();
  // Idle escalation: 90s → sleepy, 3min → ANGRY (strict mode: beeps + notification, nags every 2min)
  const strict = () => !profile || profile.strict !== false;
  let lastNag = 0;
  setInterval(() => {
    if (timer.running) return;
    const idleMs = Date.now() - lastActivity;
    if (idleMs < 90000){
      if (mood === 'sleepy' || mood === 'angry'){ setMood('idle'); say(pick(msgs.wake)); lastNag = 0; }
      return;
    }
    if (idleMs >= 180000 && strict()){
      if (mood !== 'angry') setMood('angry');
      if (Date.now() - lastNag > 120000){
        lastNag = Date.now();
        const nag = pick(msgs.angry);
        notify(nag);                 // native notification + beeps
        say(nag, 10000);
      }
    } else if (mood === 'idle'){
      setMood('sleepy'); say(pick(msgs.sleepy));
    }
  }, 5000);

  // ---------- speech ----------
  const bubble = $('bubble');
  let sayTimer = null;
  function say(text, hold = 6000){
    bubble.textContent = text;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { bubble.textContent = pick(ambientPool()); }, hold);
  }
  const pick = a => a[Math.floor(Math.random()*a.length)];
  const msgs = {
    morning:["Good morning! Fresh day, fresh list. ☀️","Morning! Coffee first, then greatness.","Rise and grind! I already stretched my eyelid."],
    afternoon:["Afternoon check-in: you're doing fine. Probably.","Post-lunch slump? I believe in you. Mostly.","Halfway through — keep going!"],
    evening:["Evening! Let's land this day gently. 🌙","Almost done. Finish strong!","Wrapping up? Don't forget tomorrow-you."],
    addTask:["Ooh, ambitious. I like it.","Added! I'll be watching. Obviously.","On the list. No escape now."],
    done:["YES! One down! 🎉","Crushed it. I'd clap if I had hands.","Look at you go!","Check! That felt good, didn't it?"],
    undone:["Un-checking? Bold move.","Back on the list it goes."],
    allDone:["EVERYTHING DONE?! I'm not crying, you're crying. 🥹","Perfect day! You absolute legend!","List = destroyed. Go touch grass, champion."],
    sleepy:["Zzz… oh! You still there?","Getting quiet around here… *yawn*","I'll just rest my eyelid for a sec…"],
    wake:["Oh hey, welcome back!","There you are! I was about to nap.","Movement detected. Resuming stare. 👀"],
    angry:["HEY. The cursor. Move it. 😤","I see ZERO productivity happening.","Blink is NOT amused. Back to work!","Your tasks miss you. I checked.","Don't make me stare harder.","That deadline isn't going to meet itself!"],
    focusStart:["Focus mode. I won't blink. Much.","Locking in. You've got this.","Timer's on — go go go!"],
    focusEnd:["TIME! Great session. Stretch those arms! 🙆","Ding! Focus complete. Hydrate, human.","Timer's up! You earned a break."],
    breakEnd:["Break's over! Back to it. 💪","Recharged? Let's go!"],
    past:["Time travel! Here's how that day went.","Looking back, are we? Nostalgic."],
    future:["Planning ahead? Very responsible of you.","Future-you says thanks!"]
  };
  function ambientPool(){
    const h = new Date().getHours();
    if (h < 12) return msgs.morning;
    if (h < 18) return msgs.afternoon;
    return msgs.evening;
  }

  // ---------- toast + sound + native notifications ----------
  const toastEl = $('toast');
  let toastTimer = null;
  function toast(text){
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }
  function beep(times = 2){
    try{
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++){
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'sine'; o.frequency.value = 880;
        const t = ctx.currentTime + i * 0.35;
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        o.start(t); o.stop(t + 0.3);
      }
    }catch(e){}
  }
  function notify(text){
    toast(text); beep();
    try{ new Notification('Blink 👀', { body: text }); }catch(e){}   // native OS notification in Electron
  }

  // ---------- confetti ----------
  function confetti(){
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shapes = ['🎉','⭐','💜','✨','🟡','🟢'];
    for (let i = 0; i < 26; i++){
      const s = document.createElement('div');
      s.className = 'confetti';
      s.textContent = pick(shapes);
      s.style.left = Math.random()*100 + 'vw';
      s.style.animationDuration = 2.2 + Math.random()*2 + 's';
      s.style.fontSize = 13 + Math.random()*16 + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 4600);
    }
  }

  // ---------- day data ----------
  function loadDay(){
    day = load(keyFor(viewDate)) || { tasks: [], rems: [] };
    renderDate(); renderTasks(); renderRems();
  }

  // ---------- date bar ----------
  function renderDate(){
    const today = new Date();
    $('dateLabel').textContent = sameDay(viewDate, today) ? 'Today — ' + fmt(viewDate) : fmt(viewDate);
    $('todayChip').classList.toggle('hidden', sameDay(viewDate, today));
  }
  function shiftDay(n){
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate() + n);
    loadDay();
    const today = new Date();
    if (!sameDay(viewDate, today)) say(pick(viewDate < today ? msgs.past : msgs.future));
  }
  $('prevDay').onclick = () => shiftDay(-1);
  $('nextDay').onclick = () => shiftDay(1);
  $('todayChip').onclick = () => { viewDate = new Date(); loadDay(); };

  // ---------- tasks ----------
  function renderTasks(){
    const ul = $('taskList'); ul.innerHTML = '';
    day.tasks.forEach((t, i) => {
      const li = document.createElement('li');
      if (t.done) li.classList.add('done');
      const cb = document.createElement('button');
      cb.className = 'checkbox'; cb.setAttribute('aria-label', t.done ? 'Mark not done' : 'Mark done');
      cb.textContent = t.done ? '✓' : '';
      cb.onclick = () => toggleTask(i);
      const span = document.createElement('span');
      span.className = 't-text'; span.textContent = t.text;
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '🗑️'; del.setAttribute('aria-label','Delete task');
      del.onclick = () => { day.tasks.splice(i,1); renderTasks(); saveDay(); };
      li.append(cb, span, del); ul.append(li);
    });
    $('taskEmpty').classList.toggle('hidden', day.tasks.length > 0);
    const done = day.tasks.filter(t => t.done).length;
    $('taskCount').textContent = day.tasks.length ? `${done}/${day.tasks.length} done` : '';
    $('progressFill').style.width = day.tasks.length ? (done/day.tasks.length*100) + '%' : '0%';
    $('carryBtn').classList.toggle('hidden', !(day.tasks.some(t => !t.done) && viewDate <= new Date()));
  }
  function addTask(text){
    text = text.trim(); if (!text) return;
    day.tasks.push({ text, done:false });
    renderTasks(); saveDay();
  }
  function toggleTask(i){
    day.tasks[i].done = !day.tasks[i].done;
    renderTasks(); saveDay();
    if (day.tasks[i].done){
      const all = day.tasks.every(t => t.done);
      if (all){
        setMood('happy'); say(pick(msgs.allDone), 8000); confetti(); beep(3);
        setTimeout(() => setMood('idle'), 4000);
        if (sameDay(viewDate, new Date())) bumpStreak();
      } else {
        setMood('happy'); say(pick(msgs.done));
        setTimeout(() => setMood(timer.running ? 'focused' : 'idle'), 1800);
      }
    } else say(pick(msgs.undone));
  }
  $('addTask').onclick = () => { addTask($('taskInput').value); $('taskInput').value=''; say(pick(msgs.addTask)); $('taskInput').focus(); };
  $('taskInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('addTask').click(); });

  $('carryBtn').onclick = () => {
    const unfinished = day.tasks.filter(t => !t.done);
    if (!unfinished.length) return;
    const tmr = new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate() + 1);
    const tmrDay = load(keyFor(tmr)) || { tasks: [], rems: [] };
    unfinished.forEach(t => {
      if (!tmrDay.tasks.some(x => x.text === t.text)) tmrDay.tasks.push({ text: t.text, done:false });
    });
    day.tasks = day.tasks.filter(t => t.done);
    renderTasks();
    save(keyFor(tmr), tmrDay);
    saveDay();
    say(`Moved ${unfinished.length} task${unfinished.length>1?'s':''} to tomorrow. Tomorrow-you can handle it. 😌`, 7000);
  };

  // ---------- streak ----------
  function bumpStreak(){
    const todayStr = new Date().toDateString();
    if (profile.lastPerfect === todayStr) return;
    const y = new Date(); y.setDate(y.getDate()-1);
    profile.streak = (profile.lastPerfect === y.toDateString()) ? (profile.streak||0)+1 : 1;
    profile.lastPerfect = todayStr;
    save('blink:profile', profile);
    renderStreak();
  }
  function renderStreak(){ $('streak').textContent = '🔥 ' + currentStreak(); }

  // ---------- timer ----------
  const timer = { total: 25*60, left: 25*60, running:false, iv:null, isBreak:false };
  function renderTimer(){
    const face = pad(Math.floor(timer.left/60)) + ':' + pad(timer.left%60);
    $('timerFace').textContent = face;
    $('miniFace').textContent = face;
    $('timerFace').classList.toggle('running', timer.running);
    $('timerStart').textContent = timer.running ? 'Pause' : (timer.left < timer.total ? 'Resume' : 'Start');
    $('miniStart').textContent = timer.running ? '⏸' : '▶';
  }
  document.querySelectorAll('.modes button').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('.modes button').forEach(x => x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');
      stopTimer();
      timer.total = timer.left = parseInt(b.dataset.mins,10)*60;
      timer.isBreak = b.textContent.includes('Break');
      renderTimer();
    };
  });
  function stopTimer(){ timer.running = false; clearInterval(timer.iv); renderTimer(); }
  function toggleTimer(){
    if (timer.running){ stopTimer(); setMood('idle'); say("Paused. I'll allow it."); return; }
    timer.running = true; renderTimer();
    if (!timer.isBreak){ setMood('focused'); say(pick(msgs.focusStart)); }
    timer.iv = setInterval(() => {
      timer.left--;
      if (timer.left <= 0){
        stopTimer(); timer.left = timer.total; renderTimer();
        setMood('alarmed');
        notify(timer.isBreak ? pick(msgs.breakEnd) : pick(msgs.focusEnd));
        say(timer.isBreak ? pick(msgs.breakEnd) : pick(msgs.focusEnd), 8000);
        setTimeout(() => setMood('idle'), 5000);
      } else renderTimer();
    }, 1000);
  }
  $('timerStart').onclick = toggleTimer;
  $('miniStart').onclick = toggleTimer;
  $('timerReset').onclick = () => { stopTimer(); timer.left = timer.total; renderTimer(); setMood('idle'); };

  // ---------- reminders ----------
  function renderRems(){
    const ul = $('remList'); ul.innerHTML = '';
    day.rems.forEach((r, i) => {
      const li = document.createElement('li');
      if (r.fired) li.classList.add('fired');
      const time = document.createElement('span'); time.className = 'rem-time'; time.textContent = r.time;
      const span = document.createElement('span'); span.style.flex = '1'; span.textContent = r.text;
      const del = document.createElement('button'); del.className = 'del'; del.textContent = '🗑️'; del.setAttribute('aria-label','Delete reminder');
      del.onclick = () => { day.rems.splice(i,1); renderRems(); saveDay(); };
      li.append(time, span, del); ul.append(li);
    });
    $('remEmpty').classList.toggle('hidden', day.rems.length > 0);
  }
  $('addRem').onclick = () => {
    const t = $('remTime').value, txt = $('remText').value.trim();
    if (!t || !txt){ toast('Give me a time and a message!'); return; }
    day.rems.push({ time:t, text:txt, fired:false });
    day.rems.sort((a,b) => a.time.localeCompare(b.time));
    $('remText').value = '';
    renderRems(); saveDay();
    say(`Got it — I'll poke you at ${t}.`);
  };
  setInterval(() => {
    if (!sameDay(viewDate, new Date())) return;
    const now = new Date();
    const hhmm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    let changed = false;
    day.rems.forEach(r => {
      if (!r.fired && r.time <= hhmm){
        r.fired = true; changed = true;
        setMood('alarmed');
        notify('🔔 ' + r.text);
        say('🔔 Reminder: ' + r.text, 9000);
        setTimeout(() => setMood('idle'), 4000);
      }
    });
    if (changed){ renderRems(); saveDay(); }
  }, 15000);

  // ---------- widget window controls ----------
  $('compactBtn').onclick = () => {
    const c = document.body.classList.toggle('compact');
    $('compactBtn').textContent = c ? '🗖' : '🗕';
    if (window.blinkAPI) window.blinkAPI.resize(c ? 'mini' : 'full');
    say(c ? "Mini mode! Small but still watching. 👁️" : "Aaand we're back. Full desk-buddy glory.");
  };
  $('hideBtn').onclick = () => { if (window.blinkAPI) window.blinkAPI.hide(); };

  // rollover: if the app stays open past midnight, jump to the new day
  setInterval(() => {
    const now = new Date();
    if (sameDay(viewDate, now)) return;
    const yesterday = new Date(now); yesterday.setDate(now.getDate()-1);
    if (sameDay(viewDate, yesterday)){
      viewDate = new Date();
      loadDay();
      say("New day, new list! Yesterday is saved. ✨", 8000);
    }
  }, 60000);

  // ---------- calendar, stats & productivity KPI ----------
  let calMonth = new Date();

  function dayStats(d){
    const rec = load(keyFor(d));
    if (!rec || !rec.tasks || !rec.tasks.length) return null;
    const done = rec.tasks.filter(t => t.done).length;
    return { total: rec.tasks.length, done, pct: done / rec.tasks.length };
  }

  function computeKPI(){
    // Last 30 days: 60% avg completion + 20% perfect-day ratio + 20% current streak (capped at 10)
    let sum = 0, active = 0, perfect = 0;
    for (let i = 0; i < 30; i++){
      const d = new Date(); d.setDate(d.getDate() - i);
      const s = dayStats(d);
      if (s){ active++; sum += s.pct; if (s.pct === 1) perfect++; }
    }
    if (!active) return { score: 0, label: "No data yet — add some tasks and come back!" };
    const avg = sum / active;
    const streakNow = currentStreak();
    const score = Math.round(60 * avg + 20 * (perfect / active) + 20 * Math.min(streakNow, 10) / 10);
    const label =
      score >= 85 ? "🚀 Machine mode. Blink is in awe." :
      score >= 65 ? "💪 Solid! You show up and it shows." :
      score >= 40 ? "🌱 Building momentum — keep stacking days." :
                    "👀 Blink believes in you. Barely. But it does.";
    return { score, label };
  }

  function currentStreak(){
    let n = 0;
    const d = new Date();
    if (!dayStats(d) || dayStats(d).pct < 1) d.setDate(d.getDate() - 1); // today not perfect (yet) doesn't break it
    while (true){
      const s = dayStats(d);
      if (s && s.pct === 1){ n++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }

  function bestStreak(days = 365){
    let best = 0, run = 0;
    const d = new Date(); d.setDate(d.getDate() - days);
    for (let i = 0; i <= days; i++){
      const s = dayStats(d);
      run = (s && s.pct === 1) ? run + 1 : 0;
      if (run > best) best = run;
      d.setDate(d.getDate() + 1);
    }
    return best;
  }

  function renderCalendar(){
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    $('calTitle').textContent = calMonth.toLocaleDateString(undefined, { month:'long', year:'numeric' });
    const grid = $('calGrid'); grid.innerHTML = '';
    ['S','M','T','W','T','F','S'].forEach(d => {
      const el = document.createElement('div'); el.className = 'cal-dow'; el.textContent = d; grid.append(el);
    });
    const first = new Date(y, m, 1);
    for (let i = 0; i < first.getDay(); i++){
      const b = document.createElement('div'); b.className = 'cal-cell blank'; grid.append(b);
    }
    const today = new Date();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    let monthDone = 0, monthSum = 0, monthActive = 0;
    for (let dd = 1; dd <= daysInMonth; dd++){
      const date = new Date(y, m, dd);
      const s = dayStats(date);
      const cell = document.createElement('div');
      cell.className = 'cal-cell';
      if (sameDay(date, today)) cell.classList.add('today');
      let inner = `<span>${dd}</span>`;
      if (s){
        monthActive++; monthSum += s.pct; monthDone += s.done;
        if (s.pct === 1){
          cell.classList.add('perfect');
          inner += `<span class="fire">🔥</span>`;
        } else {
          inner += `<span class="pct">${Math.round(s.pct*100)}%</span>`;
        }
        cell.title = `${s.done}/${s.total} tasks done`;
      }
      cell.innerHTML = inner;
      cell.onclick = () => {
        viewDate = date;
        loadDay();
        $('calOverlay').classList.add('hidden');
        say(sameDay(date, today) ? "Back to today!" : pick(date < today ? msgs.past : msgs.future));
      };
      grid.append(cell);
    }
    // stats + KPI
    $('stCur').textContent = currentStreak();
    $('stBest').textContent = bestStreak();
    $('stDone').textContent = monthDone;
    $('stAvg').textContent = monthActive ? Math.round(monthSum / monthActive * 100) + '%' : '–';
    const kpi = computeKPI();
    $('kpiScore').textContent = kpi.score + ' / 100';
    $('kpiFill').style.width = kpi.score + '%';
    $('kpiLabel').textContent = kpi.label;
  }

  $('calBtn').onclick = () => {
    calMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
    renderCalendar();
    $('calOverlay').classList.remove('hidden');
  };
  $('calClose').onclick = () => $('calOverlay').classList.add('hidden');
  $('calOverlay').addEventListener('click', e => { if (e.target === $('calOverlay')) $('calOverlay').classList.add('hidden'); });
  $('calPrev').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); };
  $('calNext').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); };

  // ---------- strict mode toggle ----------
  function renderStrict(){ $('strictBtn').textContent = strict() ? '😤' : '😌'; }
  $('strictBtn').onclick = () => {
    if (!profile) return;
    profile.strict = !strict();
    save('blink:profile', profile);
    renderStrict();
    say(strict() ? "Strict mode ON. Slack off and face the eyebrow. 😤" : "Chill mode. I'll just nap when you do. 😌", 7000);
    if (!strict() && mood === 'angry') setMood('idle');
  };

  // ---------- onboarding ----------
  let obStep = 1;
  $('obNext').onclick = () => {
    if (obStep === 1){
      const name = $('obName').value.trim() || 'friend';
      profile = { name, streak:0, lastPerfect:null };
      save('blink:profile', profile);
      $('obTitle').textContent = `Great to meet you, ${name}!`;
      $('obText').textContent = "What's on your plate today? One task per line — I'll keep score.";
      $('obName').classList.add('hidden');
      $('obTasks').classList.remove('hidden');
      $('obNext').textContent = "Let's do this! 🚀";
      obStep = 2;
    } else {
      $('obTasks').value.split('\n').map(s => s.trim()).filter(Boolean).forEach(t => day.tasks.push({ text:t, done:false }));
      renderTasks(); saveDay();
      $('onboard').classList.add('hidden');
      say(`Alright ${profile.name}, I'm watching. In a supportive way.`, 7000);
      renderStreak();
    }
  };

  // ---------- boot ----------
  profile = load('blink:profile');
  loadDay();
  renderTimer();
  renderStrict();
  if (profile){
    $('onboard').classList.add('hidden');
    renderStreak();
    say(`Welcome back, ${profile.name}! ` + pick(ambientPool()), 7000);
  }
})();
