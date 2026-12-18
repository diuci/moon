export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]))
}

export function absoluteUrl(origin, pathname = '/') {
  return new URL(pathname, origin.endsWith('/') ? origin : `${origin}/`).href
}

export function renderMeta({ title, description, canonical, image = '', imageAlt = '', type = 'website', jsonLd = [] } = {}) {
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    '<meta name="robots" content="index,follow,max-image-preview:large">',
    '<meta property="og:type" content="' + escapeHtml(type) + '">',
    '<meta property="og:site_name" content="丢词夺理">',
    '<meta property="og:title" content="' + escapeHtml(title) + '">',
    '<meta property="og:description" content="' + escapeHtml(description) + '">',
    '<meta property="og:url" content="' + escapeHtml(canonical) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + escapeHtml(title) + '">',
    '<meta name="twitter:description" content="' + escapeHtml(description) + '">'
  ]
  if (image) {
    tags.push(`<meta property="og:image" content="${escapeHtml(image)}">`, `<meta name="twitter:image" content="${escapeHtml(image)}">`)
    if (imageAlt) tags.push(`<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">`, `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}">`)
  }
  for (const item of jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`)
  return tags.join('\n')
}

export function renderSitemap(urls) {
  const rows = urls.map(url => `  <url><loc>${escapeHtml(url.loc)}</loc>${url.lastmod ? `<lastmod>${escapeHtml(url.lastmod)}</lastmod>` : ''}</url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`
}

export function renderRobots({ origin, sitemap = '/sitemap.xml' } = {}) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(origin, sitemap)}\n`
}
