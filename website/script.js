// View Navigation
const navButtons = document.querySelectorAll('[data-view]');
const sections = document.querySelectorAll('.view-section');
const sidebar = document.getElementById('sidebar');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');

function switchView(viewName) {
  sections.forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (window.innerWidth <= 820) {
    sidebar.classList.remove('open');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

navButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    switchView(btn.dataset.view);
  });
});

mobileMenuBtn?.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// Toggle switches
document.querySelectorAll('.toggle-switch').forEach(t => {
  t.addEventListener('click', () => t.classList.toggle('on'));
});

// Subtle 3D Tilt on Desktop
if (window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.card-3d').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

// Ctrl+K Search Palette
const searchModal = document.getElementById('searchModal');
const searchTrigger = document.getElementById('searchTrigger');
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');

const views = [
  { id: 'home', label: '🏠 Home — OPEN-VERSE Overview' },
  { id: 'features', label: '⚡ Features — Voice, Device Control & Models' },
  { id: 'download', label: '⬇️ Download — Windows, macOS, Linux, Android (v3.0.0)' },
  { id: 'docs', label: '📘 Documentation — Guides & API Reference' },
  { id: 'community', label: '🌐 Community — Discord, GitHub & Events' },
  { id: 'support', label: '🎧 Support — FAQ & Report Issues' },
  { id: 'settings', label: '⚙️ Settings — Preferences & Connected Devices' },
  { id: 'about', label: '✨ About — OPEN-VERSE by CN2' },
  { id: 'profile', label: '👤 Profile — Chintu Account & Stats' }
];

function renderSearch(query = '') {
  const q = query.toLowerCase();
  const filtered = views.filter(v => v.label.toLowerCase().includes(q));
  searchResults.innerHTML = filtered.map(v =>
    `<button class="nav-item" onclick="switchView('${v.id}');document.getElementById('searchModal').classList.remove('open');">${v.label}</button>`
  ).join('');
}

searchTrigger?.addEventListener('click', () => {
  searchModal.classList.add('open');
  renderSearch('');
  searchInput.value = '';
  searchInput.focus();
});

searchInput?.addEventListener('input', e => renderSearch(e.target.value));
searchModal?.addEventListener('click', e => {
  if (e.target === searchModal) searchModal.classList.remove('open');
});

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    searchTrigger.click();
  } else if (e.key === 'Escape') {
    searchModal.classList.remove('open');
  }
});

// Animated Starfield Canvas
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let stars = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  stars = Array.from({ length: 90 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    s: Math.random() * 0.35 + 0.1
  }));
}

function animateStars() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
  for (const st of stars) {
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
    st.y -= st.s;
    if (st.y < 0) {
      st.y = canvas.height;
      st.x = Math.random() * canvas.width;
    }
  }
  requestAnimationFrame(animateStars);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
animateStars();
