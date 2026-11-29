import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const problems = []
for (const rel of ['index.html', 'game.html']) {
  const html = fs.readFileSync(path.join(root, rel), 'utf8')
  if (!html.includes('https://play.diuci.com/lost-moon/')) problems.push(rel + ' 未跳转 Play')
  if (/<script[^>]+src=/.test(html)) problems.push(rel + ' 仍加载旧游戏脚本')
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[moon] 旧站入口已停用并跳转 Play 游戏页')
