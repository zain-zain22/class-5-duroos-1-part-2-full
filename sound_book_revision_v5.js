/* =====================================================================
   വിഷയം തിരിച്ചുള്ള റിവിഷൻ (v5)
   ഓരോ വിഷയത്തിലെയും എല്ലാ ചാപ്റ്ററുകളുടെയും ഫൈനൽ ക്വിസ്സ് പാസ്സായാൽ ആ വിഷയത്തിന്റെ കാർഡ് തുറക്കും.
   കാർഡിൽ പ്രാക്ടീസും ചലഞ്ചും. ചോദ്യങ്ങൾ ആ വിഷയത്തിലെ ചാപ്റ്ററുകളുടേത് മാത്രം.
   ലോഡ് ക്രമം: sound_book_student_panel_v2.js → ഈ ഫയൽ
   ===================================================================== */
(function () {
  let rev = null;        // { sub, chs, mode }
  let revActive = false; // റിവിഷൻ ക്വിസ് നടക്കുന്നുണ്ടോ

  const subKey = sub => sub.id || sub.name;
  const revKey = (sub, mode) => `stats_${currentStudent}_${currentMadrasa}_rev_${mode}_${subKey(sub)}`;

  function subjectsList() {
    if (!myClass) return [];
    return (myClass.subjects || [])
      .map(s => ({ sub: s, chs: (s.chapters || []).filter(c => !c.hidden) }))
      .filter(x => x.chs.length > 0);
  }

  // ചാപ്റ്ററിന്റെ ഫൈനൽ ക്വിസ്സ് ചലഞ്ച് പാസ്സായോ
  function chapterFinalDone(ch) {
    const s = savedStatsFor(ch.id);
    return !!(s && s.progress && s.progress.qchal);
  }

  function savedRev(sub, mode) {
    try { const s = localStorage.getItem(revKey(sub, mode)); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }

  async function loadQuestions(chs) {
    const lists = await Promise.all(
      chs.map(ch => fetchJsonOrEmpty(`data/chapters/${ch.id}/quiz_data.json`, Date.now()))
    );
    const qs = [];
    lists.forEach(d => (d.questions || []).forEach(q => { if (!q.hidden && !q.isHidden) qs.push(q); }));
    return qs;
  }

  const modeLabel = mode => (mode === 'practice' ? '📝 പ്രാക്ടീസ്' : '🏆 ചലഞ്ച്');

  async function startRevision(sub, chs, mode) {
    if (!chs.every(chapterFinalDone)) {
      return alert(`${sub.name} വിഷയത്തിലെ എല്ലാ ചാപ്റ്ററുകളും പൂർത്തിയാക്കിയ ശേഷം ഇത് തുറക്കും.`);
    }
    document.getElementById('loadingLayer').style.display = 'flex';
    let qs = [];
    try { qs = await loadQuestions(chs); }
    finally { document.getElementById('loadingLayer').style.display = 'none'; }

    if (!qs.length) return alert('ഈ വിഷയത്തിൽ ചോദ്യങ്ങൾ ലഭ്യമല്ല!');

    rev = { sub, chs, mode };
    revActive = true;
    quizMode = mode;                 // 'practice' അല്ലെങ്കിൽ 'challenge' (v2 ലോജിക് ഇത് ഉപയോഗിക്കുന്നു)
    currentChapterId = null;
    userStats = defaultStats();
    activeQuizQuestions = qs.sort(() => Math.random() - 0.5);

    document.getElementById('quizModuleHeading').innerText = `🎯 ${sub.name} — ${modeLabel(mode)}`;
    document.getElementById('qInfoClass').innerHTML = `<b>ക്ലാസ്:</b> ${myClass.name}`;
    document.getElementById('qInfoSubject').innerHTML = `<b>വിഷയം:</b> ${sub.name}`;
    document.getElementById('qInfoChapter').innerHTML = `<b>ചാപ്റ്ററുകൾ:</b> ${chs.length}`;
    document.getElementById('qInfoLesson').innerHTML = `<b>ചോദ്യങ്ങൾ:</b> ${qs.length}`;
    const oldBox = document.getElementById('correctAnswerBox');
    if (oldBox) oldBox.remove();

    showView('viewQuiz');
    showNextQuizQuestion();
  }

  // വിഷയ സർട്ടിഫിക്കറ്റ്: പ്രാക്ടീസും ചലഞ്ചും രണ്ടും പൂർത്തിയായാൽ
  function downloadSubjectCertificate(sub) {
    const p = savedRev(sub, 'practice');
    const c = savedRev(sub, 'challenge');
    if (!p || !p.done || !c || !c.done) return alert('പ്രാക്ടീസും ചലഞ്ചും പൂർത്തിയാക്കിയ ശേഷം സർട്ടിഫിക്കറ്റ് ലഭിക്കും.');

    const canvas = document.createElement('canvas');
    canvas.width = 800; canvas.height = 580;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(400, 290, 50, 400, 290, 700);
    grad.addColorStop(0, '#002b52'); grad.addColorStop(1, '#000814');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 800, 580);
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 8; ctx.strokeRect(15, 15, 770, 550);
    ctx.strokeStyle = 'rgba(255,215,0,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(27, 27, 746, 526);

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('🎓 ഡിജിറ്റൽ സൗണ്ട് ബുക്ക് 🎓', 400, 75);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText('വിഷയ സർട്ടിഫിക്കറ്റ്', 400, 130);
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 32px sans-serif';
    ctx.fillText(currentStudent, 400, 215);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '16px sans-serif';
    ctx.fillText(`മദ്രസ: ${currentMadrasa}  |  ക്ലാസ്: ${myClass.name}`, 400, 255);
    ctx.fillText(`വിഷയം: ${sub.name}`, 400, 285);

    ctx.fillStyle = 'rgba(255, 215, 0, 0.05)'; ctx.fillRect(80, 310, 640, 140);
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.2)'; ctx.strokeRect(80, 310, 640, 140);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd700'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`📝 പ്രാക്ടീസ് പെനാൽറ്റി: ${p.penalty}`, 110, 345);
    ctx.fillText(`🏆 ചലഞ്ച് പെനാൽറ്റി: ${c.penalty}`, 110, 385);
    ctx.fillText(`📅 പൂർത്തിയാക്കിയ തീയതി: ${c.date}`, 110, 425);

    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText('✨ വിഷയം മുഴുവൻ പൂർത്തിയാക്കിയതിന് അഭിനന്ദനങ്ങൾ! ✨', 400, 500);

    const link = document.createElement('a');
    link.download = `Subject_Certificate_${currentStudent}_${sub.name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function finishRevision() {
    const { sub, mode } = rev;
    localStorage.setItem(revKey(sub, mode), JSON.stringify({
      done: true,
      penalty: mode === 'practice' ? (userStats.penaltyPractice || 0) : (userStats.penaltyChallenge || 0),
      date: new Date().toLocaleDateString('en-GB')
    }));
    revActive = false;
    quizMode = 'practice';
    alert(`🎉 ${sub.name} ${modeLabel(mode)} പൂർത്തിയായി! പെനാൽറ്റി: ${mode === 'practice' ? (userStats.penaltyPractice || 0) : (userStats.penaltyChallenge || 0)}`);
    showChapterList();
  }

  // റിവിഷനിൽ ചോദ്യങ്ങൾ കഴിഞ്ഞാൽ അവസാനിപ്പിക്കുക
  const v2ShowNext = window.showNextQuizQuestion;
  window.showNextQuizQuestion = function () {
    if (revActive && activeQuizQuestions.length === 0) return finishRevision();
    return v2ShowNext();
  };

  // "ആദ്യം മുതൽ" (ചലഞ്ച്) അല്ലെങ്കിൽ പ്രാക്ടീസ് വീണ്ടും: റിവിഷനിലാണെങ്കിൽ റിവിഷൻ തന്നെ ആരംഭിക്കും
  const v2SetupQuiz = window.setupQuizModule;
  window.setupQuizModule = function (mode) {
    if (revActive && rev && (mode === 'practice' || mode === 'challenge')) {
      return startRevision(rev.sub, rev.chs, mode);
    }
    return v2SetupQuiz(mode);
  };

  // ചാപ്റ്റർ തുറക്കുമ്പോൾ റിവിഷൻ മോഡ് അവസാനിപ്പിക്കുക
  const origOpenChapter = window.openChapter;
  window.openChapter = function (id) {
    revActive = false;
    return origOpenChapter(id);
  };

  // ചാപ്റ്റർ ലിസ്റ്റ് പേജിൽ വിഷയം തിരിച്ചുള്ള കാർഡുകൾ
  const origShowList = window.showChapterList;
  window.showChapterList = function () {
    revActive = false;
    origShowList();
    const box = document.getElementById('chapterMenuList');
    if (!box) return;
    box.querySelectorAll('.revision-card').forEach(el => el.remove());

    const subs = subjectsList();
    if (!subs.length) return;

    const wrap = document.createElement('div');
    wrap.className = 'revision-card';
    wrap.style.cssText = 'margin-top:24px;';

    const heading = document.createElement('h3');
    heading.style.cssText = 'margin:0 0 8px 0; font-size:17px; color:#2c3e50; text-align:left;';
    heading.textContent = '🎯 വിഷയ റിവിഷൻ';
    wrap.appendChild(heading);

    subs.forEach(({ sub, chs }) => {
      const unlocked = chs.every(chapterFinalDone);
      const doneCh = chs.filter(chapterFinalDone).length;
      const card = document.createElement('div');
      card.style.cssText = 'padding:12px; margin-bottom:10px; border-radius:10px; border:2px dashed ' +
        (unlocked ? '#e67e22' : '#bdc3c7') + '; background:' + (unlocked ? '#fef5e7' : '#f8f9fa') + ';';

      const title = document.createElement('div');
      title.style.cssText = 'text-align:left; font-size:14px; font-weight:bold; color:#2c3e50; margin-bottom:6px;';
      title.textContent = sub.name;
      card.appendChild(title);

      if (!unlocked) {
        const note = document.createElement('div');
        note.style.cssText = 'font-size:13px; color:#7f8c8d; text-align:left;';
        note.textContent = `🔒 എല്ലാ ചാപ്റ്ററുകളും പൂർത്തിയായ ശേഷം തുറക്കും (${doneCh}/${chs.length})`;
        card.appendChild(note);
      }

      const row = document.createElement('div');
      row.style.cssText = 'display:flex; gap:8px;';

      ['practice', 'challenge'].forEach(mode => {
        const saved = savedRev(sub, mode);
        const b = document.createElement('button');
        b.style.cssText = 'flex:1; width:auto; padding:10px 6px; margin:0; font-size:13px; background:' +
          (unlocked ? (mode === 'practice' ? '#3498db' : '#e67e22') : '#95a5a6') + ';';
        const status = saved && saved.done ? ` ✅ (${saved.penalty})` : '';
        b.textContent = modeLabel(mode) + status;
        b.disabled = !unlocked;
        b.onclick = () => startRevision(sub, chs, mode);
        row.appendChild(b);
      });

      card.appendChild(row);

      const pDone = savedRev(sub, 'practice');
      const cDone = savedRev(sub, 'challenge');
      if (pDone && pDone.done && cDone && cDone.done) {
        const cb = document.createElement('button');
        cb.style.cssText = 'width:100%; margin:8px 0 0 0; padding:10px; font-size:13px; background:#2ecc71;';
        cb.textContent = '📜 വിഷയ സർട്ടിഫിക്കറ്റ് ഡൗൺലോഡ്';
        cb.onclick = () => downloadSubjectCertificate(sub);
        card.appendChild(cb);
      }
      wrap.appendChild(card);
    });

    box.appendChild(wrap);
  };
})();

