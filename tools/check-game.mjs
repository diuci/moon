import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
const read = rel => fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : ''

const html = read('index.html')
if (!html) problems.push('index.html 缺失')
for (const marker of ['<title>遗失月冕</title>', 'id="stage"', 'js/game.js', '月 冕 重 辉']) {
  if (!html.includes(marker)) problems.push('index.html 缺少原版标记：' + marker)
}
if (/http-equiv=["']refresh|location\.replace|play\.diuci\.com\/lost-moon/.test(html)) problems.push('index.html 仍含跳转脚本')
if (fs.existsSync(path.join(root, 'game.html'))) problems.push('game.html 是停用时期的跳转页，应删除')
for (const rel of ['js/pixel.js', 'js/audio.js', 'js/scene.js', 'js/upgrades.js', 'js/enemy.js', 'js/game.js']) {
  if (!fs.existsSync(path.join(root, rel))) problems.push('缺少原版游戏脚本：' + rel)
}
if (read('CNAME').trim() !== 'moon.diuci.com') problems.push('CNAME 应为 moon.diuci.com')

if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[moon] 原版独立站已恢复：moon.diuci.com（index.html + 6 个游戏脚本）')
