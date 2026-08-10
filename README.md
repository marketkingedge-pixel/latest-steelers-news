# Latest Steelers News

An independent Pittsburgh Steelers fan site: live headlines, a training camp report, and a dedicated
Acrisure Stadium tracker. Static HTML/CSS/JS front end, deployed on Netlify with a serverless function
that merges public Steelers RSS feeds into one live JSON feed.

## Structure

- `index.html`, `news.html`, `stadium.html`, `about.html` — site pages
- `css/style.css` — shared stylesheet (Steelers black/gold theme)
- `js/main.js` — nav toggle, ticker, and live news rendering
- `netlify/functions/steelers-news.mts` — serverless function at `/api/steelers-news` that fetches,
  parses, de-dupes, and sorts headlines from multiple public RSS feeds server-side
- `netlify.toml` — build/publish/function configuration

## Local development

```bash
npm install -g netlify-cli
netlify dev
```

## Deployment

Connected to Netlify for continuous deployment. Custom domain: `lateststeelersnews.com`.

## Disclaimer

Unofficial fan site. Not affiliated with, endorsed by, or sponsored by the Pittsburgh Steelers or the NFL.
