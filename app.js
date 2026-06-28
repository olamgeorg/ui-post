// ============================================
// FILE 4: app.js
// ============================================
(function() {
  // ---------- STATE ----------
  let practiceQuestions = [];
  let examQuestions = [];
  let practiceIndex = 0;
  let examIndex = 0;
  let practiceSelected = null;
  let examSelected = null;
  let practiceAnswered = false;
  let examLocked = false;
  let practiceScore = 0;
  let examScore = 0;
  let practiceTotal = 0;
  let examTotal = 0;
  let examTimer = 0;
  let examInterval = null;
  let examActive = false;

  // Progress tracking
  let progress = {
      xp: 0,
      streak: 0,
      accuracy: 0,
      answered: 0,
      correct: 0,
      wrong: 0,
      wrongQuestions: [],
      subjectProgress: {}
  };

  // DOM refs
  const practiceDisplay = document.getElementById('practiceDisplay');
  const examDisplay = document.getElementById('examDisplay');
  const practiceProgress = document.getElementById('practiceProgress');
  const examProgress = document.getElementById('examProgress');
  const navStats = document.getElementById('navStats');
  const themeSelect = document.getElementById('themeSelect');
  const accentColor = document.getElementById('accentColor');
  const fontSizeSlider = document.getElementById('fontSizeSlider');
  const soundToggle = document.getElementById('soundToggle');
  const correctSoundToggle = document.getElementById('correctSoundToggle');
  const statXp = document.getElementById('statXp');
  const statStreak = document.getElementById('statStreak');
  const statAccuracy = document.getElementById('statAccuracy');
  const statAnswered = document.getElementById('statAnswered');
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  const practiceCount = document.getElementById('practiceCount');
  const examCountDisplay = document.getElementById('examCountDisplay');

  // ---------- AUDIO ----------
  let audioCtx = null;

  function playTone(freq, duration, type = 'sine') {
      if (!soundToggle.checked) return;
      try {
          if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + duration);
      } catch (e) { /* silent fail */ }
  }

  function playClick() {
      if (!soundToggle.checked) return;
      playTone(800, 0.08, 'sine');
  }

  function playCorrect() {
      if (!correctSoundToggle.checked) return;
      playTone(523, 0.15, 'sine');
      setTimeout(() => playTone(659, 0.15, 'sine'), 150);
      setTimeout(() => playTone(784, 0.2, 'sine'), 300);
  }

  function playWrong() {
      if (!correctSoundToggle.checked) return;
      playTone(300, 0.3, 'sawtooth');
  }

  // ---------- HELPERS ----------
  function shuffleArray(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
  }

  function getFilteredQuestions(subject, year) {
      let qs = ALL_QUESTIONS.filter(q => {
          if (subject !== 'all' && q.subject !== subject) return false;
          if (year !== 'all' && q.year !== year) return false;
          return true;
      });
      return qs.map(q => ({ ...q }));
  }

  function updateNavStats() {
      navStats.textContent = `⭐ ${progress.xp} XP`;
      statXp.textContent = progress.xp;
      statStreak.textContent = progress.streak;
      const acc = progress.answered > 0 ? Math.round((progress.correct / progress.answered) * 100) : 0;
      statAccuracy.textContent = acc + '%';
      statAnswered.textContent = progress.answered;
  }

  function saveProgress() {
      try {
          localStorage.setItem('ui_quiz_progress', JSON.stringify(progress));
      } catch (e) { /* ignore */ }
  }

  function loadProgress() {
      try {
          const data = localStorage.getItem('ui_quiz_progress');
          if (data) {
              const parsed = JSON.parse(data);
              Object.assign(progress, parsed);
          }
      } catch (e) { /* ignore */ }
      updateNavStats();
  }

  // ---------- PRACTICE MODE ----------
  function renderPractice() {
      if (practiceQuestions.length === 0 || practiceIndex >= practiceQuestions.length) {
          practiceDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
              <h3>🎉 Practice Complete!</h3>
              <p>Score: ${practiceScore}/${practiceTotal}</p>
              <p>Accuracy: ${practiceTotal > 0 ? Math.round((practiceScore/practiceTotal)*100) : 0}%</p>
              <button class="btn btn-primary" onclick="resetPractice()">↻ Restart Practice</button>
          </div>`;
          practiceProgress.style.width = '100%';
          practiceCount.textContent = `${practiceQuestions.length} questions`;
          return;
      }
      const q = practiceQuestions[practiceIndex];
      let html = `<div class="question-text">${practiceIndex+1}. ${q.q}</div>
                  <div style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:12px;">${q.subject.toUpperCase()} · ${q.year} · ${q.topic}</div>
                  <div class="options-grid">`;
      const letters = ['A', 'B', 'C', 'D'];
      q.opts.forEach((opt, idx) => {
          let cls = 'option-btn';
          if (practiceAnswered) {
              cls += ' disabled';
              if (idx === q.ans) cls += ' correct';
              else if (practiceSelected === idx && idx !== q.ans) cls += ' wrong';
              else if (practiceSelected === idx) cls += ' selected';
          } else {
              if (practiceSelected === idx) cls += ' selected';
          }
          html += `<button class="${cls}" data-optindex="${idx}" data-mode="practice">${letters[idx]}. ${opt}</button>`;
      });
      html += `</div>`;
      if (practiceAnswered) {
          const isCorrect = practiceSelected === q.ans;
          html += `<div class="feedback ${isCorrect ? 'correct' : 'wrong'}">${isCorrect ? '✅ Correct!' : '❌ Incorrect'}</div>`;
          if (q.explanation) {
              html += `<div style="color:var(--text-secondary);font-size:0.9rem;padding:8px 0 12px;">💡 ${q.explanation}</div>`;
          }
          html += `<div class="btn-row"><button class="btn btn-primary" id="practiceNextBtn">${practiceIndex < practiceQuestions.length-1 ? 'Next →' : 'Finish'}</button></div>`;
      }
      practiceDisplay.innerHTML = html;
      practiceProgress.style.width = `${((practiceIndex) / practiceQuestions.length) * 100}%`;
      practiceCount.textContent = `${practiceQuestions.length} questions`;

      if (!practiceAnswered) {
          document.querySelectorAll('#practiceDisplay .option-btn').forEach(btn => {
              btn.addEventListener('click', function() {
                  if (practiceAnswered) return;
                  const idx = parseInt(this.dataset.optindex);
                  practiceSelected = idx;
                  practiceAnswered = true;
                  const q = practiceQuestions[practiceIndex];
                  const isCorrect = idx === q.ans;
                  if (isCorrect) {
                      practiceScore++;
                      progress.correct++;
                      progress.xp += 10;
                      progress.streak++;
                      playCorrect();
                  } else {
                      progress.wrong++;
                      progress.streak = 0;
                      progress.wrongQuestions.push(q.id);
                      playWrong();
                  }
                  progress.answered++;
                  playClick();
                  updateNavStats();
                  saveProgress();
                  renderPractice();
              });
          });
      } else {
          const nextBtn = document.getElementById('practiceNextBtn');
          if (nextBtn) {
              nextBtn.addEventListener('click', function() {
                  if (practiceIndex < practiceQuestions.length - 1) {
                      practiceIndex++;
                      practiceSelected = null;
                      practiceAnswered = false;
                      renderPractice();
                  } else {
                      practiceDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
                          <h3>🏁 Practice Complete!</h3>
                          <p>Score: ${practiceScore}/${practiceTotal}</p>
                          <p>Accuracy: ${practiceTotal > 0 ? Math.round((practiceScore/practiceTotal)*100) : 0}%</p>
                          <button class="btn btn-primary" onclick="resetPractice()">↻ Restart Practice</button>
                      </div>`;
                      practiceProgress.style.width = '100%';
                  }
              });
          }
      }
  }

  // ---------- EXAM MODE ----------
  function renderExam() {
      if (examQuestions.length === 0 || examIndex >= examQuestions.length || !examActive) {
          if (examActive) {
              clearInterval(examInterval);
              examActive = false;
          }
          examDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
              <h3>🎯 Exam Complete!</h3>
              <p>Score: ${examScore}/${examTotal}</p>
              <p>Accuracy: ${examTotal > 0 ? Math.round((examScore/examTotal)*100) : 0}%</p>
              <button class="btn btn-primary" onclick="resetExam()">↻ Restart Exam</button>
          </div>`;
          examProgress.style.width = '100%';
          examCountDisplay.textContent = '0 questions';
          return;
      }
      const q = examQuestions[examIndex];
      let html = `<div class="question-text">${examIndex+1}. ${q.q}</div>
                  <div style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:12px;">${q.subject.toUpperCase()} · ${q.year} · ${q.topic}</div>
                  <div class="options-grid exam-mode">`;
      const letters = ['A', 'B', 'C', 'D'];
      q.opts.forEach((opt, idx) => {
          let cls = 'option-btn';
          if (examLocked) {
              cls += ' disabled';
              if (examSelected === idx) cls += ' selected';
              if (idx === q.ans && examSelected !== null) cls += ' correct';
              if (examSelected === idx && idx !== q.ans && examSelected !== null) cls += ' wrong';
          } else {
              if (examSelected === idx) cls += ' selected';
          }
          html += `<button class="${cls}" data-optindex="${idx}" data-mode="exam">${letters[idx]}. ${opt}</button>`;
      });
      html += `</div>`;
      if (examLocked) {
          const isCorrect = examSelected === q.ans;
          html += `<div class="feedback ${isCorrect ? 'correct' : 'wrong'}">${isCorrect ? '✅ Correct!' : '❌ Incorrect. Answer: ' + letters[q.ans]}</div>`;
          html += `<div class="btn-row"><button class="btn btn-primary" id="examNextBtn">${examIndex < examQuestions.length-1 ? 'Next →' : 'Finish'}</button></div>`;
      } else {
          html += `<div style="height:10px;"></div>`;
          html += `<div class="btn-row"><button class="btn btn-secondary" id="examLockBtn">🔒 Submit Answer</button></div>`;
      }
      examDisplay.innerHTML = html;
      examProgress.style.width = `${((examIndex) / examQuestions.length) * 100}%`;
      examCountDisplay.textContent = `${examQuestions.length} questions`;

      if (!examLocked) {
          document.querySelectorAll('#examDisplay .option-btn').forEach(btn => {
              btn.addEventListener('click', function() {
                  if (examLocked) return;
                  const idx = parseInt(this.dataset.optindex);
                  examSelected = idx;
                  renderExam();
                  playClick();
                  this.classList.add('tone-click');
                  setTimeout(() => this.classList.remove('tone-click'), 300);
              });
          });
          const lockBtn = document.getElementById('examLockBtn');
          if (lockBtn) {
              lockBtn.addEventListener('click', function() {
                  if (examSelected === null) {
                      alert('Please select an answer first.');
                      return;
                  }
                  examLocked = true;
                  const q = examQuestions[examIndex];
                  const isCorrect = examSelected === q.ans;
                  if (isCorrect) {
                      examScore++;
                      progress.correct++;
                      progress.xp += 10;
                      progress.streak++;
                      playCorrect();
                  } else {
                      progress.wrong++;
                      progress.streak = 0;
                      progress.wrongQuestions.push(q.id);
                      playWrong();
                  }
                  progress.answered++;
                  updateNavStats();
                  saveProgress();
                  renderExam();
              });
          }
      } else {
          const nextBtn = document.getElementById('examNextBtn');
          if (nextBtn) {
              nextBtn.addEventListener('click', function() {
                  if (examIndex < examQuestions.length - 1) {
                      examIndex++;
                      examSelected = null;
                      examLocked = false;
                      renderExam();
                  } else {
                      clearInterval(examInterval);
                      examActive = false;
                      examDisplay.innerHTML = `<div style="text-align:center;padding:30px 0;">
                          <h3>🏁 Exam Complete!</h3>
                          <p>Score: ${examScore}/${examTotal}</p>
                          <p>Accuracy: ${examTotal > 0 ? Math.round((examScore/examTotal)*100) : 0}%</p>
                          <button class="btn btn-primary" onclick="resetExam()">↻ Restart Exam</button>
                      </div>`;
                      examProgress.style.width = '100%';
                  }
              });
          }
      }
  }

  // ---------- RESET FUNCTIONS ----------
  window.resetPractice = function() {
      const subject = document.getElementById('practiceSubject').value;
      const year = document.getElementById('practiceYear').value;
      practiceQuestions = getFilteredQuestions(subject, year);
      practiceIndex = 0;
      practiceSelected = null;
      practiceAnswered = false;
      practiceScore = 0;
      practiceTotal = 0;
      renderPractice();
      updateNavStats();
  };

  window.resetExam = function() {
      const subject = document.getElementById('examSubject').value;
      const year = document.getElementById('examYear').value;
      const count = parseInt(document.getElementById('examCount').value) || 10;
      let qs = getFilteredQuestions(subject, year);
      qs = shuffleArray(qs).slice(0, Math.min(count, qs.length));
      examQuestions = qs;
      examIndex = 0;
      examSelected = null;
      examLocked = false;
      examScore = 0;
      examTotal = 0;
      examActive = true;
      clearInterval(examInterval);
      renderExam();
      updateNavStats();
  };

  function navigateTo(page) {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelector(`.nav-btn[data-page="${page}"]`).classList.add('active');
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      document.getElementById(`page-${page}`).classList.add('active');
  }
  window.navigateTo = navigateTo;

  // ---------- FILTERS ----------
  document.getElementById('practiceFilterBtn').addEventListener('click', resetPractice);
  document.getElementById('examFilterBtn').addEventListener('click', resetExam);

  // ---------- NAVIGATION ----------
  document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', function() {
          const page = this.dataset.page;
          navigateTo(page);
      });
  });

  // ---------- SETTINGS ----------
  function applyTheme(theme) {
      if (theme === 'dark') document.body.classList.add('dark');
      else document.body.classList.remove('dark');
      localStorage.setItem('ui_quiz_theme', theme);
  }

  themeSelect.addEventListener('change', function() {
      applyTheme(this.value);
  });

  accentColor.addEventListener('input', function() {
      const val = this.value;
      document.documentElement.style.setProperty('--accent', val);
      localStorage.setItem('ui_quiz_accent', val);
      document.querySelectorAll('.progress-fill').forEach(el => {
          el.style.background = `linear-gradient(90deg, ${val}, #7c3aed)`;
      });
  });

  fontSizeSlider.addEventListener('input', function() {
      const val = this.value;
      document.documentElement.style.setProperty('--font-size-base', val + 'px');
      document.body.style.fontSize = val + 'px';
      localStorage.setItem('ui_quiz_fontsize', val);
  });

  soundToggle.addEventListener('change', function() {
      localStorage.setItem('ui_quiz_sound', this.checked);
  });

  correctSoundToggle.addEventListener('change', function() {
      localStorage.setItem('ui_quiz_correctsound', this.checked);
  });

  resetProgressBtn.addEventListener('click', function() {
      if (confirm('Reset all progress?')) {
          progress = { xp: 0, streak: 0, accuracy: 0, answered: 0, correct: 0, wrong: 0, wrongQuestions: [], subjectProgress: {} };
          saveProgress();
          updateNavStats();
      }
  });

  // Load saved settings
  const savedTheme = localStorage.getItem('ui_quiz_theme') || 'light';
  themeSelect.value = savedTheme;
  applyTheme(savedTheme);

  const savedAccent = localStorage.getItem('ui_quiz_accent') || '#1a56cc';
  accentColor.value = savedAccent;
  document.documentElement.style.setProperty('--accent', savedAccent);
  document.querySelectorAll('.progress-fill').forEach(el => {
      el.style.background = `linear-gradient(90deg, ${savedAccent}, #7c3aed)`;
  });

  const savedFontSize = localStorage.getItem('ui_quiz_fontsize') || '16';
  fontSizeSlider.value = savedFontSize;
  document.body.style.fontSize = savedFontSize + 'px';

  const savedSound = localStorage.getItem('ui_quiz_sound');
  if (savedSound !== null) soundToggle.checked = savedSound === 'true';

  const savedCorrectSound = localStorage.getItem('ui_quiz_correctsound');
  if (savedCorrectSound !== null) correctSoundToggle.checked = savedCorrectSound === 'true';

  // ---------- INIT ----------
  loadProgress();
  resetPractice();
  document.getElementById('examCountDisplay').textContent = '0 questions';

  // PWA
  if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('data:text/javascript,' + encodeURIComponent(`
          self.addEventListener('install', e => e.waitUntil(skipWaiting()));
          self.addEventListener('activate', e => e.waitUntil(clients.claim()));
      `)).catch(() => {});
  }

  console.log('UI Post-UTME Quiz · developed by Olamide');
})();