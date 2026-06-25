// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ===== COUNTER ANIMATION =====
function animateCounter(el, target, suffix = '') {
  const duration = 2000;
  const start = performance.now();
  const isFloat = String(target).includes('.');

  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = target * ease;
    el.textContent = (isFloat ? current.toFixed(1) : Math.floor(current)) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !entry.target.dataset.counted) {
      entry.target.dataset.counted = 'true';
      const target = parseFloat(entry.dataset.counter);
      const suffix = entry.dataset.suffix || '';
      animateCounter(entry, target, suffix);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-counter]').forEach(el => counterObserver.observe(el));

// ===== 3D GLOBE =====
function initGlobe() {
  const canvas = document.getElementById('globe-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let w, h, cx, cy;
  let rotation = 0;
  let mouseX = 0, mouseY = 0;
  let targetRotationX = 0, targetRotationY = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    w = canvas.width = rect.width;
    h = canvas.height = rect.height;
    cx = w / 2;
    cy = h / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left - cx) / cx;
    mouseY = (e.clientY - rect.top - cy) / cy;
  });

  // Dot grid for globe
  const dots = [];
  const dotCount = 400;
  for (let i = 0; i < dotCount; i++) {
    const phi = Math.acos(-1 + (2 * i) / dotCount);
    const theta = Math.sqrt(dotCount * Math.PI) * phi;
    dots.push({
      x: Math.cos(theta) * Math.sin(phi),
      y: Math.sin(theta) * Math.sin(phi),
      z: Math.cos(phi)
    });
  }

  // India highlight dots
  const indiaDots = [
    {lat: 28.6, lon: 77.2}, {lat: 19.0, lon: 72.8}, {lat: 13.0, lon: 80.2},
    {lat: 22.5, lon: 88.3}, {lat: 12.9, lon: 77.5}, {lat: 17.3, lon: 78.4},
    {lat: 26.8, lon: 80.9}, {lat: 23.0, lon: 72.5}, {lat: 18.5, lon: 73.8}
  ];

  function latLonToXYZ(lat, lon, r) {
    const phi = (90 - lat) * Math.PI / 180;
    const theta = (lon + 180) * Math.PI / 180;
    return {
      x: -(r * Math.sin(phi) * Math.cos(theta)),
      y: r * Math.cos(phi),
      z: r * Math.sin(phi) * Math.sin(theta)
    };
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const radius = Math.min(w, h) * 0.35;

    // Auto rotation
    rotation += 0.003;
    targetRotationX += (mouseY * 0.5 - targetRotationX) * 0.05;
    targetRotationY += (mouseX * 0.5 - targetRotationY) * 0.05;

    // Draw dots
    dots.forEach(dot => {
      const rx = dot.x * Math.cos(targetRotationY) - dot.z * Math.sin(targetRotationY);
      const rz = dot.x * Math.sin(targetRotationY) + dot.z * Math.cos(targetRotationY);
      const ry = dot.y * Math.cos(targetRotationX) - rz * Math.sin(targetRotationX);
      const rz2 = dot.y * Math.sin(targetRotationX) + rz * Math.cos(targetRotationX);

      const x3d = rx * Math.cos(rotation) - rz2 * Math.sin(rotation);
      const z3d = rx * Math.sin(rotation) + rz2 * Math.cos(rotation);
      const y3d = ry;

      const scale = radius / (radius + z3d * radius * 0.5 + 200);
      const x2d = cx + x3d * radius * scale;
      const y2d = cy + y3d * radius * scale;
      const size = Math.max(1, 2.5 * scale);
      const alpha = Math.max(0.1, (z3d + 1) / 2 * 0.6);

      ctx.beginPath();
      ctx.arc(x2d, y2d, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 208, 132, ${alpha})`;
      ctx.fill();
    });

    // Draw India highlights
    indiaDots.forEach(ind => {
      const pos = latLonToXYZ(ind.lat, ind.lon + rotation * 30, 1);
      const rx = pos.x * Math.cos(targetRotationY) - pos.z * Math.sin(targetRotationY);
      const rz = pos.x * Math.sin(targetRotationY) + pos.z * Math.cos(targetRotationY);
      const ry = pos.y * Math.cos(targetRotationX) - rz * Math.sin(targetRotationX);
      const rz2 = pos.y * Math.sin(targetRotationX) + rz * Math.cos(targetRotationX);

      const x3d = rx * Math.cos(rotation) - rz2 * Math.sin(rotation);
      const z3d = rx * Math.sin(rotation) + rz2 * Math.cos(rotation);
      const y3d = ry;

      if (z3d > -0.3) {
        const scale = radius / (radius + z3d * radius * 0.5 + 200);
        const x2d = cx + x3d * radius * scale;
        const y2d = cy + y3d * radius * scale;

        ctx.beginPath();
        ctx.arc(x2d, y2d, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(249, 115, 22, ${0.8 * Math.max(0, z3d + 0.5)})`;
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(x2d, y2d, 8 * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(249, 115, 22, ${0.2 * Math.max(0, z3d + 0.5)})`;
        ctx.fill();
      }
    });

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.05, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 208, 132, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    requestAnimationFrame(draw);
  }
  draw();
}

// ===== 3D PARTICLE VISUALIZER =====
function initVisualizer() {
  const canvas = document.getElementById('viz-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let w, h;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    w = canvas.width = rect.width - 40;
    h = canvas.height = 200;
  }
  resize();

  const particles = [];
  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      size: Math.random() * 3 + 1,
      color: ['#00d084', '#00a8ff', '#a855f7', '#f97316'][Math.floor(Math.random() * 4)]
    });
  }

  function draw() {
    ctx.fillStyle = 'rgba(10, 10, 15, 0.1)';
    ctx.fillRect(0, 0, w, h);

    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Connect nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 80) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(0, 208, 132, ${0.15 * (1 - dist / 80)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    });

    requestAnimationFrame(draw);
  }
  draw();
}

// ===== CHAT SYSTEM =====
let sessionCO2 = 0, sessionMoney = 0, sessionChats = 0;

function addMessage(text, isUser = false) {
  const container = document.getElementById('chat-messages');
  if (!container) return;

  const msg = document.createElement('div');
  msg.className = `message ${isUser ? 'message-user' : 'message-bot'}`;

  if (isUser) {
    msg.textContent = text;
  } else {
    msg.innerHTML = text;

    // Add copy/speak buttons
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    actions.innerHTML = `
      <button class="msg-btn" onclick="copyMessage(this)" title="Copy">
        📋 Copy
      </button>
      <button class="msg-btn" onclick="speakMessage(this)" title="Read Aloud">
        🔊 Speak
      </button>
    `;
    msg.appendChild(actions);
  }

  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  const container = document.getElementById('chat-messages');
  if (!container) return null;

  const typing = document.createElement('div');
  typing.className = 'message message-bot';
  typing.id = 'typing-indicator';
  typing.innerHTML = `
    <div style="display:flex;gap:4px;align-items:center;padding:4px 0;">
      <div style="width:8px;height:8px;border-radius:50%;background:var(--accent-green);animation:typingBounce 1s infinite 0s;"></div>
      <div style="width:8px;height:8px;border-radius:50%;background:var(--accent-green);animation:typingBounce 1s infinite 0.2s;"></div>
      <div style="width:8px;height:8px;border-radius:50%;background:var(--accent-green);animation:typingBounce 1s infinite 0.4s;"></div>
    </div>
    <style>@keyframes typingBounce{0%,100%{transform:translateY(0);opacity:0.4;}50%{transform:translateY(-6px);opacity:1;}}</style>
  `;
  container.appendChild(typing);
  container.scrollTop = container.scrollHeight;
  return typing;
}

function sendMessage() {
  const input = document.getElementById('chat-input');
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  addMessage(text, true);
  input.value = '';

  const typing = showTyping();

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text })
  })
  .then(r => r.json())
  .then(data => {
    if (typing) typing.remove();
    addMessage(data.reply);
    updateSessionStats();
  })
  .catch(err => {
    if (typing) typing.remove();
    addMessage('<div class="ai-response"><p style="color:#ef4444;">⚠️ Network error. Please try again.</p></div>');
  });
}

function quickAsk(text) {
  const input = document.getElementById('chat-input');
  if (input) {
    input.value = text;
    sendMessage();
  }
}

// ===== VOICE INPUT =====
let recognition = null;
let isRecording = false;

function initVoice() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    const micBtn = document.getElementById('mic-btn');
    if (micBtn) micBtn.style.display = 'none';
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-IN';

  recognition.onstart = () => {
    isRecording = true;
    const btn = document.getElementById('mic-btn');
    if (btn) {
      btn.classList.add('recording');
      btn.innerHTML = '🔴';
    }
    const input = document.getElementById('chat-input');
    if (input) input.placeholder = 'Listening... Speak now!';
  };

  recognition.onend = () => {
    isRecording = false;
    const btn = document.getElementById('mic-btn');
    if (btn) {
      btn.classList.remove('recording');
      btn.innerHTML = '🎙️';
    }
    const input = document.getElementById('chat-input');
    if (input) input.placeholder = 'Ask about sustainability...';
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map(r => r[0].transcript)
      .join('');
    const input = document.getElementById('chat-input');
    if (input) input.value = transcript;

    if (event.results[0].isFinal) {
      setTimeout(() => sendMessage(), 500);
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    isRecording = false;
    const btn = document.getElementById('mic-btn');
    if (btn) {
      btn.classList.remove('recording');
      btn.innerHTML = '🎙️';
    }
  };
}

function toggleVoice() {
  if (!recognition) {
    alert('Voice input is not supported in your browser. Try Chrome or Edge.');
    return;
  }

  if (isRecording) {
    recognition.stop();
  } else {
    recognition.start();
  }
}

// ===== TEXT TO SPEECH =====
function speakMessage(btn) {
  const msgDiv = btn.closest('.message-bot');
  if (!msgDiv) return;

  // Get text content excluding buttons
  const clone = msgDiv.cloneNode(true);
  const actions = clone.querySelector('.message-actions');
  if (actions) actions.remove();

  const text = clone.textContent.trim();
  if (!text) return;

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.lang = 'en-IN';

  // Try to find a good voice
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => v.lang.includes('en-IN')) || 
                          voices.find(v => v.lang.includes('en-GB')) ||
                          voices.find(v => v.lang.includes('en-US'));
  if (preferredVoice) utterance.voice = preferredVoice;

  utterance.onstart = () => {
    btn.innerHTML = '⏸️ Stop';
    btn.style.color = '#ef4444';
  };

  utterance.onend = () => {
    btn.innerHTML = '🔊 Speak';
    btn.style.color = '';
  };

  window.speechSynthesis.speak(utterance);
}

// ===== COPY MESSAGE =====
function copyMessage(btn) {
  const msgDiv = btn.closest('.message-bot');
  if (!msgDiv) return;

  const clone = msgDiv.cloneNode(true);
  const actions = clone.querySelector('.message-actions');
  if (actions) actions.remove();

  const text = clone.textContent.trim();

  navigator.clipboard.writeText(text).then(() => {
    const original = btn.innerHTML;
    btn.innerHTML = '✅ Copied!';
    btn.style.color = '#10b981';
    setTimeout(() => {
      btn.innerHTML = original;
      btn.style.color = '';
    }, 2000);
  }).catch(() => {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    btn.innerHTML = '✅ Copied!';
    setTimeout(() => btn.innerHTML = '📋 Copy', 2000);
  });
}

// ===== SESSION STATS =====
function updateSessionStats() {
  fetch('/api/stats')
    .then(r => r.json())
    .then(data => {
      sessionCO2 += data.co2;
      sessionMoney += data.money;
      sessionChats += data.chats;

      const co2El = document.getElementById('session-co2');
      const moneyEl = document.getElementById('session-money');
      const chatsEl = document.getElementById('session-chats');

      if (co2El) co2El.textContent = sessionCO2.toFixed(1) + ' kg';
      if (moneyEl) moneyEl.textContent = '₹' + Math.floor(sessionMoney);
      if (chatsEl) chatsEl.textContent = sessionChats;
    });
}

// ===== ROTATING FACTS =====
function rotateFacts() {
  const factEl = document.getElementById('rotating-fact');
  if (!factEl) return;

  fetch('/api/fact')
    .then(r => r.json())
    .then(data => {
      factEl.style.opacity = '0';
      setTimeout(() => {
        factEl.textContent = data.fact;
        factEl.style.opacity = '1';
      }, 300);
    });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  // initGlobe(); // Replaced by initEarthViz
  initVisualizer();
  initVoice();

  // Chat input enter key
  const chatInput = document.getElementById('chat-input');
  if (chatInput) {
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  }

  // Rotating facts
  rotateFacts();
  setInterval(rotateFacts, 15000);

  // Initial welcome message
  const chatMessages = document.getElementById('chat-messages');
  if (chatMessages && chatMessages.children.length === 0) {
    addMessage(`<div class="ai-response">
      <div class="ai-welcome">
        <div class="ai-wave" style="font-size:2.5rem;margin-bottom:0.5rem;">👋</div>
        <h3>Namaste! Welcome to CarbonIQ</h3>
        <p>I am your personal sustainability AI coach powered by advanced algorithms. I can help you with:</p>
        <div class="ai-topics-grid">
          <span class="ai-topic-tag" onclick="quickAsk('How to save electricity?')">⚡ Energy</span>
          <span class="ai-topic-tag" onclick="quickAsk('Best transport options?')">🚗 Transport</span>
          <span class="ai-topic-tag" onclick="quickAsk('How to start composting?')">♻️ Waste</span>
          <span class="ai-topic-tag" onclick="quickAsk('Water saving tips?')">💧 Water</span>
          <span class="ai-topic-tag" onclick="quickAsk('Sustainable food choices?')">🍽️ Food</span>
          <span class="ai-topic-tag" onclick="quickAsk('Green shopping tips?')">🛒 Shopping</span>
        </div>
        <p class="ai-prompt">What would you like to explore today?</p>
      </div>
    </div>`);
  }
});


// ===== ULTRA 3D EARTH VISUALIZER =====
function initEarthViz() {
  const canvas = document.getElementById('earth-viz');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let w, h, cx, cy;
  let time = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    w = canvas.width = rect.width;
    h = canvas.height = rect.height;
    cx = w / 2;
    cy = h / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  // Earth parameters
  const earthRadius = Math.min(w, h) * 0.28;
  const atmosphereRadius = earthRadius * 1.35;
  const ringInner = earthRadius * 1.6;
  const ringOuter = earthRadius * 2.2;

  // Continent data (simplified lat/lon points)
  const continents = [
    // India + Asia
    [[68,8],[77,8],[97,25],[120,25],[135,35],[140,50],[130,55],[100,55],[80,45],[70,35],[68,20]],
    // Africa
    [[-17,15],[15,5],[40,10],[50,0],[45,-20],[35,-35],[20,-35],[10,-20],[0,-5],[-10,5],[-17,15]],
    // Europe
    [[-10,50],[30,60],[40,55],[45,50],[35,40],[20,35],[10,35],[0,40],[-5,45],[-10,50]],
    // North America
    [[-170,60],[-140,70],[-100,75],[-80,70],[-70,55],[-60,45],[-80,30],[-100,25],[-120,35],[-140,50],[-170,60]],
    // South America
    [[-80,10],[-60,5],[-35,-5],[-35,-20],[-50,-40],[-70,-50],[-75,-30],[-75,-10],[-80,10]],
    // Australia
    [[113,-12],[153,-12],[153,-40],[140,-40],[130,-35],[120,-30],[113,-20],[113,-12]],
  ];

  // Cities with glow
  const cities = [
    {name:'Delhi', lat:28.6, lon:77.2, pop:1.0},
    {name:'Mumbai', lat:19.0, lon:72.8, pop:0.9},
    {name:'Bangalore', lat:12.9, lon:77.5, pop:0.7},
    {name:'Chennai', lat:13.0, lon:80.2, pop:0.6},
    {name:'Kolkata', lat:22.5, lon:88.3, pop:0.7},
    {name:'Hyderabad', lat:17.3, lon:78.4, pop:0.6},
    {name:'Pune', lat:18.5, lon:73.8, pop:0.5},
    {name:'Ahmedabad', lat:23.0, lon:72.5, pop:0.5},
    {name:'New York', lat:40.7, lon:-74.0, pop:0.8},
    {name:'London', lat:51.5, lon:-0.1, pop:0.7},
    {name:'Tokyo', lat:35.6, lon:139.6, pop:0.9},
    {name:'Sydney', lat:-33.8, lon:151.2, pop:0.5},
    {name:'Sao Paulo', lat:-23.5, lon:-46.6, pop:0.7},
    {name:'Cairo', lat:30.0, lon:31.2, pop:0.6},
  ];

  // Orbiting satellites/data points
  const orbitPoints = [];
  for (let i = 0; i < 30; i++) {
    orbitPoints.push({
      angle: (Math.PI * 2 * i) / 30,
      speed: 0.002 + Math.random() * 0.003,
      radius: ringInner + Math.random() * (ringOuter - ringInner),
      size: 1 + Math.random() * 2,
      color: ['#00d084','#00a8ff','#a855f7','#f97316'][Math.floor(Math.random()*4)]
    });
  }

  function latLonToXYZ(lat, lon, r) {
    const phi = (90 - lat) * Math.PI / 180;
    const theta = (lon + 180) * Math.PI / 180;
    return {
      x: -(r * Math.sin(phi) * Math.cos(theta)),
      y: r * Math.cos(phi),
      z: r * Math.sin(phi) * Math.sin(theta)
    };
  }

  function project3D(x, y, z, rotationY, rotationX) {
    // Rotate around Y axis
    let rx = x * Math.cos(rotationY) - z * Math.sin(rotationY);
    let rz = x * Math.sin(rotationY) + z * Math.cos(rotationY);
    // Rotate around X axis
    let ry = y * Math.cos(rotationX) - rz * Math.sin(rotationX);
    let rz2 = y * Math.sin(rotationX) + rz * Math.cos(rotationX);
    return { x: rx, y: ry, z: rz2 };
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    time += 0.008;
    const rotY = time;
    const rotX = Math.sin(time * 0.3) * 0.15;

    // ===== ATMOSPHERE GLOW =====
    const atmGrad = ctx.createRadialGradient(cx, cy, earthRadius * 0.8, cx, cy, atmosphereRadius);
    atmGrad.addColorStop(0, 'rgba(0, 208, 132, 0.0)');
    atmGrad.addColorStop(0.5, 'rgba(0, 168, 255, 0.08)');
    atmGrad.addColorStop(0.8, 'rgba(0, 208, 132, 0.05)');
    atmGrad.addColorStop(1, 'rgba(0, 208, 132, 0.0)');
    ctx.fillStyle = atmGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, atmosphereRadius, 0, Math.PI * 2);
    ctx.fill();

    // ===== OUTER RING =====
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.2);

    // Ring segments with gradient
    for (let i = 0; i < 360; i += 3) {
      const angle = (i * Math.PI) / 180;
      const x1 = Math.cos(angle) * ringInner;
      const y1 = Math.sin(angle) * ringInner;
      const x2 = Math.cos(angle) * ringOuter;
      const y2 = Math.sin(angle) * ringOuter;

      const alpha = 0.15 + 0.1 * Math.sin(angle * 3 + time * 2);
      ctx.strokeStyle = `rgba(0, 208, 132, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Ring dots
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 + time * 0.5;
      const r = ringInner + ((i % 3) / 3) * (ringOuter - ringInner);
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      const size = 1 + Math.sin(time * 3 + i) * 0.5;

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 208, 132, ${0.3 + 0.3 * Math.sin(time * 2 + i)})`;
      ctx.fill();
    }
    ctx.restore();

    // ===== EARTH BASE =====
    // Dark ocean
    ctx.beginPath();
    ctx.arc(cx, cy, earthRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1628';
    ctx.fill();

    // ===== CONTINENTS =====
    continents.forEach((continent, ci) => {
      const projected = [];
      continent.forEach(([lon, lat]) => {
        const pos = latLonToXYZ(lat, lon, earthRadius);
        const proj = project3D(pos.x, pos.y, pos.z, rotY, rotX);
        projected.push(proj);
      });

      // Draw continent
      ctx.beginPath();
      let first = true;
      projected.forEach((p, i) => {
        if (p.z > -earthRadius * 0.3) {
          const scale = 400 / (400 + p.z * 0.5);
          const x2d = cx + p.x * scale;
          const y2d = cy + p.y * scale;

          if (first) {
            ctx.moveTo(x2d, y2d);
            first = false;
          } else {
            ctx.lineTo(x2d, y2d);
          }
        }
      });
      ctx.closePath();

      // Continent color with lighting
      const lightAngle = Math.sin(rotY + ci) * 0.5 + 0.5;
      const r = Math.floor(20 + lightAngle * 40);
      const g = Math.floor(80 + lightAngle * 60);
      const b = Math.floor(40 + lightAngle * 30);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.9)`;
      ctx.fill();

      // Continent border glow
      ctx.strokeStyle = `rgba(0, 208, 132, ${0.1 + lightAngle * 0.1})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // ===== CITY GLOWS =====
    cities.forEach((city, i) => {
      const pos = latLonToXYZ(city.lat, city.lon + rotY * (180/Math.PI), earthRadius);
      const proj = project3D(pos.x, pos.y, pos.z, 0, rotX);

      if (proj.z > -earthRadius * 0.2) {
        const scale = 400 / (400 + proj.z * 0.5);
        const x2d = cx + proj.x * scale;
        const y2d = cy + proj.y * scale;

        // Glow
        const glowSize = 8 + 4 * Math.sin(time * 2 + i);
        const glowGrad = ctx.createRadialGradient(x2d, y2d, 0, x2d, y2d, glowSize);
        glowGrad.addColorStop(0, `rgba(249, 115, 22, ${0.6 * city.pop})`);
        glowGrad.addColorStop(0.5, `rgba(249, 115, 22, ${0.2 * city.pop})`);
        glowGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(x2d, y2d, glowSize, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(x2d, y2d, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#f97316';
        ctx.fill();

        // India cities get extra glow
        if (city.name === 'Delhi' || city.name === 'Mumbai') {
          const pulseSize = 15 + 8 * Math.sin(time * 3);
          const pulseGrad = ctx.createRadialGradient(x2d, y2d, 0, x2d, y2d, pulseSize);
          pulseGrad.addColorStop(0, 'rgba(0, 208, 132, 0)');
          pulseGrad.addColorStop(0.5, `rgba(0, 208, 132, ${0.15 * Math.sin(time * 3)})`);
          pulseGrad.addColorStop(1, 'rgba(0, 208, 132, 0)');
          ctx.fillStyle = pulseGrad;
          ctx.beginPath();
          ctx.arc(x2d, y2d, pulseSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // ===== EARTH EDGE HIGHLIGHT =====
    ctx.beginPath();
    ctx.arc(cx, cy, earthRadius, 0, Math.PI * 2);
    const edgeGrad = ctx.createLinearGradient(cx - earthRadius, cy - earthRadius, cx + earthRadius, cy + earthRadius);
    edgeGrad.addColorStop(0, 'rgba(0, 208, 132, 0.3)');
    edgeGrad.addColorStop(0.3, 'rgba(0, 168, 255, 0.1)');
    edgeGrad.addColorStop(0.7, 'rgba(0, 208, 132, 0.05)');
    edgeGrad.addColorStop(1, 'rgba(0, 208, 132, 0.2)');
    ctx.strokeStyle = edgeGrad;
    ctx.lineWidth = 2;
    ctx.stroke();

    // ===== CLOUD LAYER =====
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2 + time * 0.3;
      const r = earthRadius * (0.85 + 0.15 * Math.sin(i * 7));
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r * 0.6;
      const size = 3 + Math.sin(time + i * 3) * 2;

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + 0.02 * Math.sin(time * 2 + i)})`;
      ctx.fill();
    }
    ctx.restore();

    // ===== ORBITING DATA POINTS =====
    orbitPoints.forEach((p, i) => {
      p.angle += p.speed;
      const x = cx + Math.cos(p.angle) * p.radius;
      const y = cy + Math.sin(p.angle) * p.radius * 0.4;

      // Trail
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Glow
      const glow = ctx.createRadialGradient(x, y, 0, x, y, p.size * 4);
      glow.addColorStop(0, p.color + '40');
      glow.addColorStop(1, p.color + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, p.size * 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // ===== FLOATING LABELS =====
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'center';

    // Label for India
    const indiaPos = latLonToXYZ(20, 80 + rotY * (180/Math.PI), earthRadius);
    const indiaProj = project3D(indiaPos.x, indiaPos.y, indiaPos.z, 0, rotX);
    if (indiaProj.z > -earthRadius * 0.1) {
      const scale = 400 / (400 + indiaProj.z * 0.5);
      const x2d = cx + indiaProj.x * scale;
      const y2d = cy + indiaProj.y * scale - earthRadius * 0.5;

      ctx.fillStyle = 'rgba(0, 208, 132, 0.8)';
      ctx.fillText('🇮🇳 INDIA', x2d, y2d);

      // Connection line
      ctx.strokeStyle = 'rgba(0, 208, 132, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x2d, y2d + 5);
      ctx.lineTo(cx + indiaProj.x * scale, cy + indiaProj.y * scale - 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    requestAnimationFrame(draw);
  }
  draw();
}

// Replace initGlobe with initEarthViz
document.addEventListener('DOMContentLoaded', () => {
  initEarthViz();
});
