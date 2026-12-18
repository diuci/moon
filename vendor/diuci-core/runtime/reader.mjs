// diuci-core 1.9 · 阅读舒适度组件（字号三档 + 行距两档，本机保存 diuci.reader.v1）
// 跨站统一：页面放 [data-dc-reader-bar] 工具栏与 [data-dc-reader-root] 正文容器，
// 引入 reader.css 与本 bootstrap（或调用 mountReader）即可。不联网、不追踪。

export const READER_KEY = 'diuci.reader.v1'
export const READER_SIZES = ['std', 'lg', 'xl']
export const READER_LINES = ['normal', 'loose']

export const READER_BAR_HTML = `<div class="dc-reader-bar" data-dc-reader-bar hidden aria-label="阅读设置">
  <div class="dc-reader-group" role="group" aria-label="正文字号"><span class="dc-reader-label">字号</span>
    <button type="button" class="dc-reader-btn" data-reader-size="std" aria-pressed="true">标准</button>
    <button type="button" class="dc-reader-btn" data-reader-size="lg" aria-pressed="false">大</button>
    <button type="button" class="dc-reader-btn" data-reader-size="xl" aria-pressed="false">特大</button>
  </div>
  <div class="dc-reader-group" role="group" aria-label="正文行距"><span class="dc-reader-label">行距</span>
    <button type="button" class="dc-reader-btn" data-reader-line="normal" aria-pressed="true">标准</button>
    <button type="button" class="dc-reader-btn" data-reader-line="loose" aria-pressed="false">宽松</button>
  </div>
</div>`

export function readReaderSettings() {
  const out = { size: 'std', line: 'normal' }
  try {
    const raw = JSON.parse(localStorage.getItem(READER_KEY) || '{}')
    if (raw && READER_SIZES.includes(raw.size)) out.size = raw.size
    if (raw && READER_LINES.includes(raw.line)) out.line = raw.line
  } catch (e) {}
  return out
}

export function saveReaderSettings(settings) {
  const next = {
    size: READER_SIZES.includes(settings?.size) ? settings.size : 'std',
    line: READER_LINES.includes(settings?.line) ? settings.line : 'normal'
  }
  try { localStorage.setItem(READER_KEY, JSON.stringify(next)) } catch (e) {}
  return next
}

export function applyReader(root, settings) {
  if (!root) return
  const s = settings || readReaderSettings()
  root.setAttribute('data-dc-reader-size', s.size)
  root.setAttribute('data-dc-reader-line', s.line)
  root.setAttribute('data-dc-reader-root', '')
}

export function mountReader(bar = document.querySelector('[data-dc-reader-bar]'), roots = document.querySelectorAll('[data-dc-reader-root], [data-dc-reader-target]')) {
  if (!bar) return null
  let settings = readReaderSettings()
  const rootList = () => (typeof roots === 'string' ? document.querySelectorAll(roots) : (roots && roots.forEach ? roots : document.querySelectorAll('[data-dc-reader-root], [data-dc-reader-target]')))
  const paint = () => {
    const list = rootList()
    list.forEach(el => applyReader(el, settings))
    bar.querySelectorAll('button[data-reader-size]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-reader-size') === settings.size)))
    bar.querySelectorAll('button[data-reader-line]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-reader-line') === settings.line)))
  }
  bar.hidden = false
  bar.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null
    if (!b || !bar.contains(b)) return
    const size = b.getAttribute('data-reader-size'), line = b.getAttribute('data-reader-line')
    if (size && READER_SIZES.includes(size)) settings = saveReaderSettings({ ...settings, size })
    if (line && READER_LINES.includes(line)) settings = saveReaderSettings({ ...settings, line })
    paint()
  })
  paint()
  return { paint, get settings() { return settings } }
}

// 首帧/页面末尾均可运行的自挂载脚本：隐藏工具栏变可见，并按本机设置刷新正文。
export const READER_BOOTSTRAP = `;(function(){
  function boot(){
    var bar=document.querySelector('[data-dc-reader-bar]'); if(!bar) return;
    var K='${READER_KEY}', sizes=['std','lg','xl'], lines=['normal','loose'];
    var s={size:'std',line:'normal'};
    try{var raw=JSON.parse(localStorage.getItem(K)||'{}'); if(raw&&sizes.indexOf(raw.size)>=0)s.size=raw.size; if(raw&&lines.indexOf(raw.line)>=0)s.line=raw.line;}catch(e){}
    function apply(){
      [].slice.call(document.querySelectorAll('[data-dc-reader-root], [data-dc-reader-target]')).forEach(function(el){ el.setAttribute('data-dc-reader-root',''); el.setAttribute('data-dc-reader-size',s.size); el.setAttribute('data-dc-reader-line',s.line); });
      [].slice.call(bar.querySelectorAll('button[data-reader-size]')).forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-reader-size')===s.size)); });
      [].slice.call(bar.querySelectorAll('button[data-reader-line]')).forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-reader-line')===s.line)); });
    }
    bar.hidden=false;
    bar.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('button'):null; if(!b||!bar.contains(b)) return;
      var sz=b.getAttribute('data-reader-size'), ln=b.getAttribute('data-reader-line');
      if(sz&&sizes.indexOf(sz)>=0)s.size=sz; if(ln&&lines.indexOf(ln)>=0)s.line=ln;
      try{localStorage.setItem(K,JSON.stringify(s));}catch(e){}
      apply();
    });
    apply();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();`