/* =====================================================================
   സൗണ്ട് ബുക്ക് - വിദ്യാർത്ഥി പാനൽ v2: ക്വിസ് ശബ്ദം
   ക്രമം: 1) അഡ്മിൻ റെക്കോർഡ് ചെയ്ത ശബ്ദം  2) ഗൂഗിൾ MP3 (data/tts/map.json)  3) ബ്രൗസർ ശബ്ദം
   തെറ്റിയാൽ ശരിയുത്തരം കാണിക്കും.
   ===================================================================== */
(function () {
  let ttsMap = {};
  fetch('data/tts/map.json?t=' + Date.now())
    .then(r => (r.ok ? r.json() : {}))
    .then(m => { ttsMap = m || {}; })
    .catch(() => {});

  const isArabic = t => /[\u0600-\u06FF]/.test(t);

  function fileFor(src) {
    if (!src || typeof src !== 'string') return '';
    return src.startsWith('data/') ? src : 'data/' + src;
  }

  // ബ്രൗസർ ശബ്ദം. ശബ്ദം വരാതിരുന്നാലും ക്വിസ് തടസ്സപ്പെടാതിരിക്കാൻ സമയപരിധി ഉണ്ട്
  function browserSpeak(text, arabic, done) {
    if (!('speechSynthesis' in window)) return done();
    const timer = setTimeout(done, Math.max(4000, text.length * 200));
    const end = () => { clearTimeout(timer); done(); };
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = arabic ? 'ar-SA' : 'ml-IN';
      u.rate = 0.9;
      u.onend = end;
      u.onerror = end;
      speechSynthesis.speak(u);
    } catch (e) { end(); }
  }

  // ഒരു ശബ്ദം പ്ലേ ചെയ്യുക; പൂർത്തിയാകുമ്പോൾ onEnd ഒരു തവണ മാത്രം വിളിക്കും
  function speak(src, text, onEnd) {
    const t = (text || '').trim();
    const arabic = isArabic(t);
    const file = fileFor(src) || (t ? (ttsMap[(arabic ? 'ar|' : 'ml|') + t] || '') : '');
    let finished = false, tried = false;
    const finish = () => { if (finished) return; finished = true; if (onEnd) onEnd(); };
    const fallback = () => {
      if (tried) return finish();
      tried = true;
      if (t) browserSpeak(t, arabic, finish); else finish();
    };
    if (!file) return fallback();
    globalAudio.onended = finish;
    globalAudio.onerror = fallback;
    globalAudio.src = file;
    globalAudio.play().catch(fallback);
  }

  // ക്വിസ് ചോദ്യം / ഓപ്ഷൻ പ്ലേ
  window.playQuizAudio = function (type, src, callback) {
    const q = currentQuizQuestion || {};
    const textMap = { q: q.qText, correct: q.correctText, wrong1: q.wrong1Text, wrong2: q.wrong2Text };
    const srcMap = { q: q.qSrc, correct: q.correctSrc, wrong1: q.wrong1Src, wrong2: q.wrong2Src };
    speak(src || srcMap[type], textMap[type] || '', callback);
  };

  // പോയിന്റ് സ്ലൈഡ്, വാക്ക് തുടങ്ങിയവയ്ക്കും ഉപയോഗിക്കാം: speakV2(item.audio, item.text, cb)
  window.speakV2 = function (src, text, cb) { speak(src, text, cb); };

  function clearAnswerBox() {
    const b = document.getElementById('correctAnswerBox');
    if (b) b.remove();
  }

  function showAnswerBox(text, src, onRestart) {
    clearAnswerBox();
    const box = document.createElement('div');
    box.id = 'correctAnswerBox';
    box.style.cssText = 'margin:12px 0; padding:12px; border-radius:12px; background:rgba(46,204,113,.15); border:2px solid #2ecc71; color:#fff; text-align:center;';

    const head = document.createElement('div');
    head.textContent = 'ശരിയുത്തരം:';
    head.style.cssText = 'color:#2ecc71; font-weight:bold; margin-bottom:6px; font-size:14px;';

    const ans = document.createElement('div');
    ans.textContent = text || '';
    ans.style.cssText = 'font-size:20px; font-weight:bold; margin-bottom:10px; line-height:1.5;';

    const spk = document.createElement('button');
    spk.textContent = '🔊 കേൾക്കുക';
    spk.style.cssText = 'width:auto; display:inline-block; padding:8px 16px; margin:0 4px; font-size:14px; background:#e74c3c; color:#fff; border:1px solid #f1c40f; border-radius:40px;';
    spk.onclick = () => playQuizAudio('correct', src);

    box.append(head, ans, spk);

    if (onRestart) {
      const r = document.createElement('button');
      r.textContent = 'ആദ്യം മുതൽ തുടങ്ങുക 🔄';
      r.style.cssText = 'width:auto; display:inline-block; padding:8px 16px; margin:8px 4px 0 4px; font-size:14px; background:#e67e22; color:#fff; border:none; border-radius:40px;';
      r.onclick = onRestart;
      box.appendChild(r);
    }

    document.getElementById('quizOptionsContainer').after(box);
  }

  window.renderQuizOptions = function () {
    const container = document.getElementById('quizOptionsContainer');
    container.innerHTML = '';
    clearAnswerBox();
    const q = currentQuizQuestion;
    const opts = [
      { text: q.correctText, type: 'correct', src: q.correctSrc },
      { text: q.wrong1Text, type: 'wrong1', src: q.wrong1Src },
      { text: q.wrong2Text, type: 'wrong2', src: q.wrong2Src }
    ].sort(() => Math.random() - 0.5);

    opts.forEach((opt, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'option-wrapper show';

      const btn = document.createElement('button');
      btn.className = 'btn-quiz-opt';
      btn.dataset.type = opt.type;
      btn.innerHTML = `<span>${i + 1}. </span>${opt.text || ''}`;
      btn.onclick = () => window.checkQuizAnswer(btn, opt.type);

      const spk = document.createElement('button');
      spk.className = 'option-speaker';
      spk.innerText = '🔊';
      spk.onclick = () => playQuizAudio(opt.type, opt.src);

      wrap.append(btn, spk);
      container.appendChild(wrap);
    });
  };

  window.checkQuizAnswer = function (selectedBtn, type) {
    if (quizOptionClicked) return;
    quizOptionClicked = true;
    const q = currentQuizQuestion;
    const nextBtn = document.getElementById('quizNextBtn');

    if (type === 'correct') {
      selectedBtn.classList.add('correct');
      selectedBtn.innerHTML = '✅ ' + selectedBtn.innerHTML;
      nextBtn.classList.remove('hidden');
      return;
    }

    // തെറ്റ്
    selectedBtn.classList.add('wrong');
    selectedBtn.innerHTML = '❌ ' + selectedBtn.innerHTML;
    addPenalty(10);
    document.getElementById('quizPenaltyDisplay').innerText = `പെനാൽറ്റി: +${userStats.penaltyPoints}`;

    // ശരിയുത്തരം ഹൈലൈറ്റ് ചെയ്യുക
    const correctBtn = document.querySelector('#quizOptionsContainer .btn-quiz-opt[data-type="correct"]');
    if (correctBtn) {
      correctBtn.classList.add('correct');
      correctBtn.innerHTML = '✅ ' + correctBtn.innerHTML;
    }

    if (quizMode === 'practice') {
      activeQuizQuestions.push(q);
      showAnswerBox(q.correctText, q.correctSrc);
      nextBtn.classList.remove('hidden');
    } else {
      showAnswerBox(q.correctText, q.correctSrc, () => window.setupQuizModule(quizMode));
    }
    playQuizAudio('correct', q.correctSrc);
  };

  window.nextQuizQuestion = function () {
    clearAnswerBox();
    showNextQuizQuestion();
  };

  const originalSetupQuizModule = window.setupQuizModule;
  window.setupQuizModule = function (mode) {
    clearAnswerBox();
    originalSetupQuizModule(mode);
  };
})();
