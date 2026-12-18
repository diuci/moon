import { currentTheme, initTheme, toggleTheme } from './theme.mjs'

export function mountTheme() {
  const root = document.documentElement
  const button = document.getElementById('themeBtn')
  const meta = document.getElementById('metaTheme')
  initTheme()

  function sync() {
    const dark = currentTheme() === 'dark'
    if (button) {
      button.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式')
      button.title = dark ? '切换浅色模式' : '切换深色模式'
    }
    if (meta) meta.content = dark ? '#17140f' : '#f4ede0'
  }

  if (button) button.addEventListener('click', () => {
    toggleTheme()
    sync()
  })
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener?.('change', () => {
    const hasCookie = document.cookie.split(';').some(item => item.trim().startsWith('dc-theme='))
    if (!hasCookie) {
      initTheme()
      sync()
    }
  })
  sync()
  return { root }
}

function focusFirst(container) {
  const target = container.querySelector('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
  if (target) {
    target.focus({ preventScroll: true })
    return target
  }
  return null
}

/** 确保页面存在可被 skip-link 跳转的主内容落点。 */
export function mountContentTarget() {
  let target = document.getElementById('main-content')
  if (!target) {
    target = document.querySelector('main, [role="main"], .vp-doc, #app')
    if (target) {
      target.id = 'main-content'
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    }
  }
  return target
}

export function mountMenu() {
  const button = document.getElementById('menuBtn')
  const menu = document.getElementById('dcMenu')
  if (!button || !menu) return () => {}
  let lastFocus = null
  const close = (restoreFocus = false) => {
    if (menu.hidden) return
    menu.hidden = true
    button.setAttribute('aria-expanded', 'false')
    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true })
  }
  const open = () => {
    lastFocus = document.activeElement
    menu.hidden = false
    button.setAttribute('aria-expanded', 'true')
    focusFirst(menu)
  }
  const onButton = event => {
    event.stopPropagation()
    if (menu.hidden) open()
    else close(true)
  }
  const onDocument = event => {
    if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) close()
  }
  const onKey = event => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault()
      close(true)
    }
  }
  const onMenuClick = event => {
    if (event.target.closest?.('a')) close()
  }
  // 页面滚动后顶栏会离开视口；此时固定定位的移动菜单若留在顶上会失去上下文，随手势收起。
  const onScroll = () => {
    if (!menu.hidden) close()
  }
  // 从窄屏切到桌面布局时，菜单按钮隐藏；同步收起面板，避免回到窄屏时自行展开。
  const desktop = window.matchMedia?.('(min-width: 1081px)')
  const onBreakpoint = event => {
    if (event.matches && !menu.hidden) close()
  }
  button.addEventListener('click', onButton)
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
  menu.addEventListener('click', onMenuClick)
  window.addEventListener('scroll', onScroll, { passive: true })
  desktop?.addEventListener?.('change', onBreakpoint)
  return () => {
    button.removeEventListener('click', onButton)
    document.removeEventListener('click', onDocument)
    document.removeEventListener('keydown', onKey)
    menu.removeEventListener('click', onMenuClick)
    window.removeEventListener('scroll', onScroll)
    desktop?.removeEventListener?.('change', onBreakpoint)
  }
}

// 桌面顶栏四支柱下拉：点按钮开合；点外 / Escape / 焦点离开时收起。
// 键盘：按钮 Enter/Space 开合，↑↓/Home/End 进入或移动，Esc 收起并把焦点还给按钮。
export function mountNavGroups() {
  const groups = [...document.querySelectorAll('.dc-nav-group')]
  if (!groups.length) return () => {}
  const itemsOf = group => [...group.querySelectorAll('.dc-nav-panel a[href]')]
  const close = group => {
    group.querySelector('.dc-nav-panel')?.setAttribute('hidden', '')
    group.querySelector('.dc-nav-gbtn')?.setAttribute('aria-expanded', 'false')
  }
  const closeAll = except => {
    for (const group of groups) if (group !== except) close(group)
  }
  const open = (group, focus = false) => {
    closeAll(group)
    const panel = group.querySelector('.dc-nav-panel')
    const button = group.querySelector('.dc-nav-gbtn')
    panel?.removeAttribute('hidden')
    button?.setAttribute('aria-expanded', 'true')
    if (focus) focusFirst(panel)
  }
  const cleanups = []
  for (const group of groups) {
    const button = group.querySelector('.dc-nav-gbtn')
    const panel = group.querySelector('.dc-nav-panel')
    if (!button || !panel) continue
    const onButton = event => {
      event.stopPropagation()
      if (button.getAttribute('aria-expanded') === 'true') close(group)
      else open(group)
    }
    const onButtonKey = event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const items = itemsOf(group)
      if (!items.length) return
      const isOpen = button.getAttribute('aria-expanded') === 'true'
      if (!isOpen) open(group, false)
      if (event.key === 'ArrowUp' || event.key === 'End') items[items.length - 1].focus()
      else items[0].focus()
    }
    const onPanelKey = event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      const items = itemsOf(group)
      const index = items.indexOf(document.activeElement)
      if (index < 0) return
      event.preventDefault()
      if (event.key === 'Home') items[0].focus()
      else if (event.key === 'End') items[items.length - 1].focus()
      else if (event.key === 'ArrowDown') items[(index + 1) % items.length].focus()
      else items[(index - 1 + items.length) % items.length].focus()
    }
    const onFocusOut = event => {
      if (!group.contains(event.relatedTarget)) close(group)
    }
    button.addEventListener('click', onButton)
    button.addEventListener('keydown', onButtonKey)
    panel.addEventListener('keydown', onPanelKey)
    group.addEventListener('focusout', onFocusOut)
    cleanups.push(() => {
      button.removeEventListener('click', onButton)
      button.removeEventListener('keydown', onButtonKey)
      panel.removeEventListener('keydown', onPanelKey)
      group.removeEventListener('focusout', onFocusOut)
    })
  }
  const onDocument = event => {
    if (!event.target.closest?.('.dc-nav-group')) closeAll(null)
  }
  const onKey = event => {
    if (event.key !== 'Escape') return
    const opened = groups.find(group => group.querySelector('.dc-nav-gbtn')?.getAttribute('aria-expanded') === 'true')
    if (opened) {
      close(opened)
      opened.querySelector('.dc-nav-gbtn')?.focus()
    } else {
      closeAll(null)
    }
  }
  document.addEventListener('click', onDocument)
  document.addEventListener('keydown', onKey)
  cleanups.push(() => {
    document.removeEventListener('click', onDocument)
    document.removeEventListener('keydown', onKey)
  })
  return () => cleanups.forEach(fn => fn())
}

export function mountChrome() {
  mountTheme()
  mountContentTarget()
  const offMenu = mountMenu()
  const offGroups = mountNavGroups()
  return () => {
    offMenu()
    offGroups()
  }
}