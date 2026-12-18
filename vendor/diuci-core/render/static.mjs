import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { CHROME_ICONS, ICON_PATHS } from '../config/icons.mjs'
import { escapeHtml, renderMeta } from './seo.mjs'
import { THEME_BOOTSTRAP, THEME_COLORS } from '../runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITES = JSON.parse(readFileSync(path.join(ROOT, 'config', 'sites.json'), 'utf8'))

export function getSites() {
  return SITES.sites
}

export function getSite(id) {
  const site = SITES.sites.find(item => item.id === id)
  if (!site) throw new Error(`未知站点：${id}`)
  return site
}

export function getGroups() {
  return SITES.groups
}

export function getBrand() {
  return SITES.brand
}

export function getTabs() {
  const home = getSite('home')
  return [
    { id: 'home', label: home.shortLabel, href: home.href, icon: home.icon },
    ...getGroups().map(group => ({
      id: group.id,
      label: group.label,
      href: group.sites.length === 1 ? getSite(group.sites[0]).href : group.hub,
      icon: group.icon
    }))
  ]
}

export function getActiveTab(currentSite = 'home') {
  if (currentSite === 'home') return 'home'
  const group = getGroups().find(item => item.sites.includes(currentSite))
  return group ? group.id : 'home'
}

function icon(name) {
  return (ICON_PATHS[name] || []).map(d => `<path d="${d}"/>`).join('')
}

function themeIcon() {
  return `<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="${CHROME_ICONS.sun}"/></svg><svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.moon}"/></svg>`
}

function siteMarkup(site, currentSite, className = '') {
  const on = site.id === currentSite
  const cls = className ? ` class="${className}${on ? ' on' : ''}"` : (on ? ' class="on"' : '')
  return `<a${cls} href="${site.href}"${on ? ' aria-current="page"' : ''}>${site.label}</a>`
}

export function renderSkipLink(label = '跳到正文', target = 'main-content') {
  return `<a class="dc-skip-link" href="#${escapeHtml(target)}">${escapeHtml(label)}</a>`
}

export function renderHeader({ currentSite = 'home' } = {}) {
  const current = getSite(currentSite)
  const home = getSite('home')
  const desktopHome = siteMarkup(home, currentSite)
  const desktopGroups = getGroups().map(group => {
    const btnOn = group.sites.includes(currentSite) ? ' on' : ''
    const items = group.sites.map(id => siteMarkup(getSite(id), currentSite, 'dc-nav-site')).join('')
    return `<div class="dc-nav-group">
        <button type="button" class="dc-nav-gbtn${btnOn}" aria-expanded="false" aria-haspopup="true" aria-controls="dcNav-${group.id}">${group.label}<svg class="dc-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.caret}"/></svg></button>
        <div class="dc-nav-panel" id="dcNav-${group.id}" hidden>
          <a class="dc-nav-hub" href="${group.hub}"><span><b>${group.label}</b> · ${group.blurb}</span><i>看全部 →</i></a>${items}
        </div>
      </div>`
  }).join('\n      ')
  const mobileHome = siteMarkup(home, currentSite, 'dc-menu-home')
  const mobileGroups = getGroups().map(group => {
    const items = group.sites.map(id => siteMarkup(getSite(id), currentSite)).join('')
    return `<section class="dc-menu-group" aria-label="${group.label} · ${group.blurb}">
        <a class="dc-menu-ghead" href="${group.hub}"><b>${group.label}</b><span>${group.blurb}</span></a>
        <div class="dc-menu-links">${items}</div>
      </section>`
  }).join('\n      ')
  return `${renderSkipLink()}
<nav class="dc-nav" aria-label="全站导航">
  <div class="dc-nav-in">
    <a class="dc-brand" href="${current.href}">
      <span class="dc-seal">${current.seal}</span>
      <span class="dc-brand-tx"><span class="dc-brand-t">${current.brandName}</span><span class="dc-brand-s">${current.brandSub}</span></span>
    </a>
    <div class="dc-nav-links" aria-label="全部站点">
      ${desktopHome}
      ${desktopGroups}
    </div>
    <form class="dc-global-search" action="${SITES.searchUrl}" method="get" role="search">
      <input type="search" name="q" placeholder="全站搜一搜" aria-label="全站搜索" autocomplete="off">
      <button type="submit" aria-label="提交全站搜索" title="全站搜索"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.search}"/></svg></button>
    </form>
    <button class="dc-menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-haspopup="true" aria-controls="dcMenu" aria-label="全部站点"><svg class="i-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.bars}"/></svg><svg class="i-x" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHROME_ICONS.x}"/></svg></button>
    <button class="dc-theme-btn" id="themeBtn" type="button" aria-label="切换深色模式" title="切换深色模式">${themeIcon()}</button>
  </div>
  <nav class="dc-menu" id="dcMenu" hidden aria-label="全部站点"><div class="dc-menu-in">
      ${mobileHome}
      ${mobileGroups}
  </div></nav>
</nav>`
}

export function renderFooter() {
  const links = getSites().map(site => `<a href="${site.href}">${site.label}</a>`).join('')
  return `<footer class="dc-foot">
  <div class="dc-foot-in">
    <div class="dc-foot-l">${SITES.footerText}</div>
    <nav aria-label="全部站点">${links}<a href="${SITES.legalUrl}">${SITES.legalLabel}</a></nav>
  </div>
</footer>`
}

export function renderTabBar({ currentSite = 'home', activeTab = '' } = {}) {
  const active = activeTab || getActiveTab(currentSite)
  const tabs = getTabs().map(tab => `<a class="dc-tab${tab.id === active ? ' on' : ''}" href="${tab.href}"${tab.id === active ? ' aria-current="page"' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icon(tab.icon)}</svg><span class="tx">${tab.label}</span></a>`).join('')
  return `<nav class="dc-tabbar" aria-label="快捷导航">${tabs}</nav>`
}

function scriptTag(script) {
  return script.startsWith('<script') ? script : `<script>${script}</script>`
}

/**
 * 独立静态页的统一外壳（无框架页面唯一入口）。
 * 负责 head/SEO/主题首帧/核心样式/顶栏/页脚/底栏/skip-link/main 落点与挂载脚本，
 * 站点只提供页面正文与少量扩展，不再手拼 <head> 或重复抄主题脚本。
 */
export function renderStandalonePage({
  title,
  description = '',
  canonical,
  image = '',
  imageAlt = '',
  type = 'website',
  jsonLd = [],
  currentSite = 'home',
  lang = 'zh-CN',
  headHtml = '',
  headerClass = '',
  mainClass = '',
  mainHtml = '',
  bodyClass = '',
  stylesheets = [],
  bodyEndHtml = '',
  favicon = '/favicon.svg',
  scripts = [],
  skipTarget = 'main-content'
} = {}) {
  if (!title || !canonical) throw new Error('renderStandalonePage 需要 title 与 canonical')
  const extraJsonLd = Array.isArray(jsonLd) ? jsonLd : [jsonLd]
  const meta = renderMeta({ title, description, canonical, image, imageAlt, type, jsonLd: extraJsonLd })
  const css = stylesheets.map(href => `<link rel="stylesheet" href="${escapeHtml(href)}">`).join('\n')
  const header = headerClass ? `<header class="${escapeHtml(headerClass)}">${renderHeader({ currentSite })}</header>` : renderHeader({ currentSite })
  const mainAttrs = `id="${escapeHtml(skipTarget)}"${mainClass ? ` class="${escapeHtml(mainClass)}"` : ''} tabindex="-1"`
  const bodyScripts = scripts.map(scriptTag).join('\n')
  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<link rel="icon" href="${escapeHtml(favicon)}" type="image/svg+xml">
${css}
<meta name="theme-color" content="${THEME_COLORS.light}" id="metaTheme">
${headHtml}
<script>${THEME_BOOTSTRAP}</script>
</head>
<body${bodyClass ? ` class="${escapeHtml(bodyClass)}"` : ''}>
${header}
<main ${mainAttrs}>${mainHtml}</main>
${renderFooter()}
${renderTabBar({ currentSite })}
${bodyEndHtml}
${bodyScripts}
</body>
</html>
`
}

/** 统一 404 / 离线空状态页：带全站导航、搜索和返回入口。 */
export function renderNotFoundPage({
  currentSite = 'home',
  title = '这页还没收好',
  description = '链接可能写错了，或者内容已经搬家。',
  homeHref = '',
  canonical = '',
  extraLinks = [],
  stylesheets = [],
  scripts = [],
  favicon = '/favicon.svg'
} = {}) {
  const site = getSite(currentSite)
  const home = homeHref || site.href
  const links = extraLinks.map(item => `<a class="dc-chip" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`).join('')
  const pillars = getGroups().map(group => `<a class="dc-chip" href="${escapeHtml(group.hub)}">${escapeHtml(group.label)} · ${escapeHtml(group.name)}</a>`).join('')
  const recs = [
    { href: getSite('k12').href, label: '读一篇古诗文' },
    { href: 'https://ciju.diuci.com/gushi/', label: '读一个成语故事' },
    { href: getSite('play').href, label: '玩一局语文游戏' }
  ].map(item => `<a class="dc-chip" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`).join('')
  const mainHtml = `<section class="dc-not-found">
  <p class="dc-not-found-code" aria-hidden="true">404</p>
  <h1>${escapeHtml(title)}</h1>
  <p class="dc-not-found-desc">${escapeHtml(description)}</p>
  <form class="dc-not-found-search" action="${escapeHtml(SITES.searchUrl)}" method="get" role="search">
    <label class="dc-sr-only" for="dcNotFoundQ">全站搜索</label>
    <input id="dcNotFoundQ" type="search" name="q" placeholder="搜一首诗、一句好词、一个字谜…" autocomplete="off">
    <button class="dc-button" type="submit">全站搜索</button>
  </form>
  <div class="dc-not-found-links"><a class="dc-button" href="${escapeHtml(home)}">回${escapeHtml(site.label)}首页</a>${links}</div>
  <div class="dc-not-found-group" aria-label="四支柱入口"><h2>四个学习入口</h2><div class="dc-not-found-links">${pillars}</div></div>
  <div class="dc-not-found-group" aria-label="推荐去处"><h2>不知道去哪？先试这三个</h2><div class="dc-not-found-links">${recs}</div></div>
</section>`
  return renderStandalonePage({
    title: `${title} | ${site.brandName} · 丢词夺理`,
    description,
    canonical: canonical || `${site.href}404.html`,
    currentSite,
    mainClass: 'dc-container dc-page-in',
    mainHtml,
    stylesheets,
    scripts,
    favicon
  })
}