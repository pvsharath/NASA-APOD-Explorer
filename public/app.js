const el = (id) => document.getElementById(id);

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error('Fetch failed');
  return res.json();
}

async function showToday() {
  try {
    const data = await fetchJson('/api/apod/today');
    renderFeatured(data);
  } catch (e) {
    console.error(e);
  }
}

function renderFeatured(data) {
  el('title').textContent = data.title || '';
  el('date').textContent = data.date || '';
  el('explanation').textContent = data.explanation || '';
  el('copyright').textContent = data.copyright ? `© ${data.copyright}` : '';

  const media = el('media');
  media.innerHTML = '';
  if (data.media_type === 'image') {
    const img = document.createElement('img');
    img.src = data.url;
    img.alt = data.title || 'apod image';
    media.appendChild(img);
  } else if (data.media_type === 'video') {
    const iframe = document.createElement('iframe');
    iframe.src = data.url;
    iframe.frameBorder = 0;
    iframe.allowFullscreen = true;
    media.appendChild(iframe);
  }
}

async function viewDate(date) {
  try {
    const data = await fetchJson('/api/apod?date=' + date);
    renderFeatured(data);
  } catch (e) {
    console.error(e);
    alert('Failed to load APOD for that date.');
  }
}

async function loadGallery() {
  try {
    const items = await fetchJson('/api/apod/recent?count=12');
    const gallery = el('gallery');
    gallery.innerHTML = '';
    items.reverse().forEach((item) => {
      const card = document.createElement('div');
      card.className = 'thumb';
      const img = document.createElement('img');
      img.src = item.media_type === 'image' ? item.url : '/placeholder.png';
      img.alt = item.title || '';
      const caption = document.createElement('div');
      caption.className = 'caption';
      caption.textContent = `${item.date} — ${item.title}`;
      card.appendChild(img);
      card.appendChild(caption);
      card.addEventListener('click', () => renderFeatured(item));
      gallery.appendChild(card);
    });
  } catch (e) {
    console.error(e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  el('todayBtn').addEventListener('click', showToday);
  el('viewBtn').addEventListener('click', () => {
    const date = el('datePicker').value;
    if (!date) return alert('Pick a date');
    viewDate(date);
  });

  // init
  showToday();
  loadGallery();
});
