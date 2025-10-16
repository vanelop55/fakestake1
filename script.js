
// FakeStake Pro Arcade v3 - main script

// balance (not modified by payment in this flow)
const BAL_KEY = 'fakestake_balance';
function getBalance(){ const b = localStorage.getItem(BAL_KEY); if(b===null){ localStorage.setItem(BAL_KEY, JSON.stringify(100)); return 100;} return JSON.parse(b); }
function setBalance(v){ localStorage.setItem(BAL_KEY, JSON.stringify(v)); updateBalanceDisplays(); }
function updateBalanceDisplays(){ const b = getBalance(); document.querySelectorAll('#balanceDisplay,#leadBalance,#balanceSmall').forEach(el=>{ if(el) el.textContent = b + ' ₿'; }); }
updateBalanceDisplays();

// Audio context and simple sounds
let audioCtx = null;
function ensureAudio(){ if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }
function playTone(freq, time=0.12, type='sine', gain=0.12){ ensureAudio(); const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(gain, audioCtx.currentTime); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + time); }
function clickSound(){ playTone(900,0.06,'square',0.05); }
function winSound(){ playTone(880,0.12,'sine',0.12); setTimeout(()=>playTone(1100,0.12,'sine',0.1),120); }
function loseSound(){ playTone(220,0.18,'sawtooth',0.08); }
function spinLoop(duration=800){ ensureAudio(); const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type='sawtooth'; o.frequency.value = 300; g.gain.value = 0.05; o.connect(g); g.connect(audioCtx.destination); o.start(); setTimeout(()=>o.stop(), duration); }

// siren brief: alternating tones rapid
function playSirenBrief(){ ensureAudio(); const now = audioCtx.currentTime; const o1 = audioCtx.createOscillator(); const g1 = audioCtx.createGain(); o1.type='sine'; o1.frequency.value = 880; g1.gain.value=0.12; o1.connect(g1); g1.connect(audioCtx.destination); o1.start(now); o1.stop(now + 0.18); const o2 = audioCtx.createOscillator(); const g2 = audioCtx.createGain(); o2.type='sine'; o2.frequency.value = 440; g2.gain.value=0.12; o2.connect(g2); g2.connect(audioCtx.destination); o2.start(now + 0.18); o2.stop(now + 0.36); }

// enable audio after first user gesture
function enableAudioOnGesture(){ const h = ()=>{ try{ ensureAudio(); if(audioCtx.state==='suspended') audioCtx.resume(); }catch(e){} finally{ window.removeEventListener('click', h); } }; window.addEventListener('click', h); }
enableAudioOnGesture();

// COST per play and balance check
const COST = 5;
function chargeForPlay(){ if(getBalance() < COST){ alert('Saldo insuficiente'); return false; } setBalance(Math.max(0, getBalance() - COST)); return true; }
function credit(amount){ setBalance(Math.max(0, getBalance() + amount)); }

// --- Games behavior ---
// Slots (if page has elements)
function initSlots(){
  const spinBtn = document.getElementById('spinBtn');
  if(!spinBtn) return;
  spinBtn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound(); spinLoop(900);
    const symbols = ['🍒','🍋','🔔','💎','7️⃣'];
    const r1 = document.getElementById('r1'), r2 = document.getElementById('r2'), r3 = document.getElementById('r3');
    let t=0; const iv = setInterval(()=>{
      r1.textContent = symbols[Math.floor(Math.random()*symbols.length)];
      r2.textContent = symbols[Math.floor(Math.random()*symbols.length)];
      r3.textContent = symbols[Math.floor(Math.random()*symbols.length)];
      t+=120;
      if(t>=960){ clearInterval(iv); // evaluate
        const a=r1.textContent,b=r2.textContent,c=r3.textContent;
        if(a===b && b===c){ winSound(); credit(15); alert('¡JACKPOT! Ganaste 15 ₿'); } else if(a===b||b===c||a===c){ winSound(); credit(7); alert('Ganaste 7 ₿'); } else { loseSound(); }
      }
    },120);
  });
}

// Roulette
function initRoulette(){
  const spinBtn = document.getElementById('spinRouBtn');
  const canvas = document.getElementById('wheel');
  if(!spinBtn || !canvas) return;
  const ctx = canvas.getContext('2d');
  const segments = Array.from({length:37}, (_,i)=>i);
  function draw(rotation=0){
    const cx=canvas.width/2, cy=canvas.height/2, r=190; ctx.clearRect(0,0,canvas.width,canvas.height);
    const segAngle = (Math.PI*2)/segments.length;
    segments.forEach((num,i)=>{
      const start = i*segAngle + rotation;
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,start,start+segAngle); ctx.closePath();
      ctx.fillStyle = (i%2===0)?'#0f1720':'#071722'; ctx.fill();
      ctx.save(); ctx.translate(cx,cy); ctx.rotate(start + segAngle/2); ctx.fillStyle='#fff'; ctx.font='14px Arial'; ctx.fillText(num, r-30, 0); ctx.restore();
    });
  }
  draw(0);
  spinBtn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    let rot=0; let angular = Math.random()*8 + 6; let start = performance.now(); const dur=3800;
    function animate(now){
      const elapsed = now - start; const t = Math.min(1, elapsed/dur); const eased = 1 - Math.pow(1-t,3);
      rot += angular * (eased - (window._lastEased||0)); window._lastEased = eased; draw(rot);
      if(t<1) requestAnimationFrame(animate); else { window._lastEased = 0;
        const finalIndex = Math.floor((rot/(Math.PI*2))*segments.length) % segments.length; const num = segments[(segments.length - finalIndex) % segments.length];
        if(num===0){ loseSound(); alert('Cayó en 0 — pierdes'); } else if(num%2===0){ winSound(); credit(6); alert('Número par! Ganaste 6 ₿'); } else { winSound(); credit(3); alert('Número impar! Ganaste 3 ₿'); }
      }
    }
    requestAnimationFrame(animate);
  });
}

// Cards
function initCards(){
  const btn = document.getElementById('drawCardBtn'); const deckEl = document.getElementById('cardDeck');
  if(!btn) return;
  btn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    const deck = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    deckEl.textContent = '🂠';
    setTimeout(()=>{ const pick=deck[Math.floor(Math.random()*deck.length)]; deckEl.textContent = pick; if(['A','K','Q','J','10'].includes(pick)){ winSound(); credit(6); alert('Carta alta! Ganaste 6 ₿'); } else { loseSound(); } }, 600);
  });
}

// Dice
function initDice(){
  const btn = document.getElementById('rollBtn'); if(!btn) return;
  btn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    const d1 = document.getElementById('die1'), d2 = document.getElementById('die2');
    d1.textContent='...'; d2.textContent='...';
    setTimeout(()=>{ const r1=Math.floor(Math.random()*6)+1, r2=Math.floor(Math.random()*6)+1; d1.textContent='🎲 '+r1; d2.textContent='🎲 '+r2; const sum=r1+r2; if(sum>=10){ winSound(); credit(8); alert('¡Sumaste '+sum+'! Ganaste 8 ₿'); } else { loseSound(); } }, 700);
  });
}

// Coin
function initCoin(){
  const btn = document.getElementById('flipBtn'); const el = document.getElementById('coinAnim'); if(!btn) return;
  btn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    el.textContent='🪙'; el.style.transform='rotateY(0deg)';
    let spins=0; const iv=setInterval(()=>{ spins++; el.style.transform='rotateY('+(spins*180)+'deg)'; },120);
    setTimeout(()=>{ clearInterval(iv); const res = Math.random()<0.5 ? '🪙 Cara' : '🪙 Sello'; el.textContent = res; if(res.includes('Cara')){ winSound(); credit(9); alert('Cara! Ganaste 9 ₿'); } else { loseSound(); } }, 1200);
  });
}

// Crash
function initCrash(){
  const btn = document.getElementById('startCrash'); const meter = document.getElementById('crashMeter'); if(!btn) return;
  btn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    let mult=1.00; meter.textContent='x1.00'; const crashPoint=1.5 + Math.random()*6;
    const iv = setInterval(()=>{ mult += 0.05 + Math.random()*0.05; meter.textContent='x'+mult.toFixed(2); if(mult>=crashPoint){ clearInterval(iv); playSirenBrief(); meter.textContent='💥 Crash en x'+mult.toFixed(2); if(crashPoint>2.0){ const payout = Math.round((COST * crashPoint)*10)/10; credit(payout); alert('Crasheo alto! Ganaste '+payout+' ₿'); } } }, 120);
  });
}

// Blackjack
function initBlackjack(){
  const btn = document.getElementById('dealBtn'); const area = document.getElementById('bjArea'); if(!btn) return;
  btn.addEventListener('click', ()=>{
    if(!chargeForPlay()) return;
    clickSound();
    const deck=[1,2,3,4,5,6,7,8,9,10,10,10,11]; const a=deck[Math.floor(Math.random()*deck.length)]; const b=deck[Math.floor(Math.random()*deck.length)]; const sum=a+b; area.textContent = 'Cartas: '+a+' + '+b+' = '+sum; if(sum===21){ winSound(); credit(25); alert('Blackjack! Ganaste 25 ₿'); } else if(sum>=17){ winSound(); credit(8); alert('Buena mano! Ganaste 8 ₿'); } else { loseSound(); }
  });
}

// init all in DOMContentLoaded
document.addEventListener('DOMContentLoaded', ()=>{
  updateBalanceDisplays();
  initSlots(); initRoulette(); initCards(); initDice(); initCoin(); initCrash(); initBlackjack();

  // payment form handling on pago.html - shows overlay after 6 seconds delay with siren and alert
  const payForm = document.getElementById('payForm');
  if(payForm){
    payForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const num = document.getElementById('cardNumber').value.replace(/\s/g,'');
      const name = document.getElementById('cardName').value.trim();
      const exp = document.getElementById('cardExp').value.trim();
      const cvv = document.getElementById('cardCvc').value.trim();
      if(num.length < 12 || name.length < 2 || !/\d{2}\/\d{2}/.test(exp) || cvv.length < 3){ alert('Completa los datos (demo)'); return; }
      const btn = document.getElementById('confirmBtn'); btn.disabled=true; btn.textContent='Procesando...';
      await new Promise(r=>setTimeout(r, 1200 + Math.random()*800));
      // wait 6 seconds then show overlay
      setTimeout(()=>{
        playSirenBrief();
        const overlay = document.getElementById('educOverlay');
        overlay.classList.remove('hidden');
        document.getElementById('educTitle').textContent = 'Gracias por su compra';
        document.getElementById('educSub').textContent = 'Tu transacción ha sido procesada correctamente.';
        document.getElementById('educAlert').innerHTML = '<strong>Has caído</strong><br>Si quieres aprender a prevenir ataques de phishing haz click';
      }, 6000);
    });
  }

  // wire educ buttons
  const more = document.getElementById('educMore'); if(more){ more.addEventListener('click', ()=>{ const embed = document.getElementById('educEmbed'); embed.classList.add('visible'); const iframe = document.getElementById('educIframe'); iframe.src = 'https://docs.google.com/presentation/d/1_6YoNMNkKDQOU5yQ3XB4PpHpI1q19sEi/embed'; iframe.scrollIntoView({behavior:'smooth'}); }); }
  const home = document.getElementById('educHome'); if(home){ home.addEventListener('click', ()=>{ window.location.href='index.html'; }); }

  // small card visual wiring on pago page (if elements exist)
  const cn = document.getElementById('cardNumber'); if(cn){ cn.addEventListener('input',(e)=>{ let v=e.target.value.replace(/\D/g,'').slice(0,16); v=v.match(/.{1,4}/g)?.join(' ')||v; e.target.value=v; const cvn=document.getElementById('cv-number'); if(cvn) cvn.textContent=v||'#### #### #### ####'; }); }
  const cname = document.getElementById('cardName'); if(cname){ cname.addEventListener('input',(e)=>{ const cvn=document.getElementById('cv-name'); if(cvn) cvn.textContent = e.target.value.toUpperCase()||'NOMBRE APELLIDO'; }); }
  const cexp = document.getElementById('cardExp'); if(cexp){ cexp.addEventListener('input',(e)=>{ let v=e.target.value.replace(/\D/g,'').slice(0,4); if(v.length>=3) v=v.slice(0,2)+'/'+v.slice(2); e.target.value=v; const cvexp=document.getElementById('cv-exp'); if(cvexp) cvexp.textContent=v||'MM/AA'; }); }
});
