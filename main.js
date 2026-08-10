// Latest Steelers News — shared front-end behavior

// Mobile nav toggle
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("nav.mainnav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => nav.classList.toggle("open"));
  }
  document.querySelectorAll("footer .year").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});

/**
 * Fetches live Steelers headlines from the Netlify function
 * (netlify/functions/steelers-news.mts), which pulls and merges
 * multiple public Steelers RSS feeds server-side.
 */
async function fetchSteelersNews(limit = 12) {
  const res = await fetch(`/api/steelers-news?limit=${limit}`);
  if (!res.ok) throw new Error("news feed unavailable");
  return res.json();
}

function timeAgo(dateStr) {
  const then = new Date(dateStr).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function newsCardHTML(item) {
  const title = escapeHTML(item.title || "Untitled");
  const link = item.link || "#";
  const src = escapeHTML(item.source || "Steelers News");
  const summary = escapeHTML((item.summary || "").slice(0, 140));
  const when = timeAgo(item.pubDate);
  return `
    <article class="card">
      <span class="src">${src}</span>
      <h3><a href="${link}" target="_blank" rel="noopener noreferrer">${title}</a></h3>
      ${summary ? `<p>${summary}${item.summary && item.summary.length > 140 ? "…" : ""}</p>` : ""}
      <span class="meta">${when}</span>
    </article>`;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function renderNewsInto(elId, opts = {}) {
  const el = document.getElementById(elId);
  if (!el) return;
  try {
    const items = await fetchSteelersNews(opts.limit || 12);
    if (!items || !items.length) throw new Error("empty");
    el.innerHTML = items.map(newsCardHTML).join("");
    const badge = document.getElementById("live-badge");
    if (badge) badge.style.display = "inline-flex";
  } catch (err) {
    el.innerHTML = `<p class="news-state">Live headlines are temporarily unavailable. Check back shortly, or head straight to
      <a href="https://www.steelers.com/news" target="_blank" rel="noopener noreferrer">Steelers.com</a>,
      <a href="https://steelersdepot.com" target="_blank" rel="noopener noreferrer">Steelers Depot</a>, or
      <a href="https://www.behindthesteelcurtain.com" target="_blank" rel="noopener noreferrer">Behind the Steel Curtain</a> for the latest.</p>`;
  }
}

async function renderTicker() {
  const track = document.getElementById("ticker-track");
  if (!track) return;
  try {
    const items = await fetchSteelersNews(10);
    if (!items || !items.length) throw new Error("empty");
    track.innerHTML = items.map((i) => `<span>🖤💛 ${escapeHTML(i.title)}</span>`).join("");
  } catch (err) {
    track.innerHTML = `<span>🖤💛 Welcome to Latest Steelers News — your home for Pittsburgh Steelers headlines and Acrisure Stadium updates.</span>`;
  }
}
