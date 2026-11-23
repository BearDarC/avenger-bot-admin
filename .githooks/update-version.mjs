import fs from 'node:fs'
import { execSync } from 'node:child_process'

const rawMsg = execSync('git log -1 --pretty=%B', { encoding: 'utf8' }).trim()
if (!rawMsg) {
  process.exit(0)
}

const firstLine = (rawMsg.split(/\r?\n/)[0] || '').trim()
if (!firstLine) {
  process.exit(0)
}

// 跳過 Merge、Revert 或明確標記 [skip-version] 的 commit
const parents = execSync('git log -1 --pretty=%P', { encoding: 'utf8' })
  .trim()
  .split(/\s+/)
  .filter(Boolean)

if (
  parents.length > 1 ||
  firstLine.startsWith('Merge ') ||
  firstLine.startsWith('Revert ') ||
  rawMsg.includes('[skip-version]')
) {
  process.exit(0)
}

// 讀取並解析 VERSION
const versionFile = 'VERSION'
const currentVersion = fs.existsSync(versionFile)
  ? fs.readFileSync(versionFile, 'utf8').trim()
  : '0.0.0'

const match = currentVersion.match(/^(\d+)\.(\d+)\.(\d+)$/)
let major = match ? Number(match[1]) : 0
let minor = match ? Number(match[2]) : 0
let patch = match ? Number(match[3]) : 0

// 規則 B：依 Commit 前綴決定升版與 CHANGELOG 分類
let section = '### 調整 (Changed)'
if (firstLine.includes('[重大]') || firstLine.includes('[架構]')) {
  major++
  minor = 0
  patch = 0
  section = '### 重大變更 (Breaking)'
} else if (firstLine.includes('[新增]')) {
  minor++
  patch = 0
  section = '### 新增 (Added)'
} else if (firstLine.includes('[修正]')) {
  patch++
  section = '### 修正 (Fixed)'
} else if (firstLine.includes('[移除]') || firstLine.includes('[刪除]')) {
  patch++
  section = '### 移除 (Removed)'
} else {
  patch++
}

const newVersion = `${major}.${minor}.${patch}`
fs.writeFileSync(versionFile, `${newVersion}\n`, 'utf8')

// 同步更新 package.json 的 version 欄位
const pkgFile = 'package.json'
if (fs.existsSync(pkgFile)) {
  const pkgRaw = fs.readFileSync(pkgFile, 'utf8')
  const updatedPkg = pkgRaw.replace(
    /("version"\s*:\s*")[^"]*(")/,
    `$1${newVersion}$2`,
  )
  fs.writeFileSync(pkgFile, updatedPkg, 'utf8')
}

// 清理前綴標籤作為項目描述
const stripped = firstLine.replace(/^\[[^\]]+\]\s*/, '').trim()
const description = stripped || firstLine

const now = new Date()
const yyyy = now.getFullYear()
const mm = String(now.getMonth() + 1).padStart(2, '0')
const dd = String(now.getDate()).padStart(2, '0')
const date = `${yyyy}-${mm}-${dd}`

const entry = `## [v${newVersion}] - ${date}\n\n${section}\n- ${description}\n\n---\n\n`

const changelogFile = 'CHANGELOG.md'
if (fs.existsSync(changelogFile)) {
  const changelog = fs.readFileSync(changelogFile, 'utf8').replace(/\r\n/g, '\n')
  const insertMatch = changelog.match(/^## \[v/m)
  const updatedChangelog =
    insertMatch && insertMatch.index !== undefined
      ? changelog.slice(0, insertMatch.index) + entry + changelog.slice(insertMatch.index)
      : `${changelog.trimEnd()}\n\n${entry}`
  fs.writeFileSync(changelogFile, updatedChangelog, 'utf8')
} else {
  fs.writeFileSync(changelogFile, `# 版本更新記錄 (Changelog)\n\n---\n\n${entry}`, 'utf8')
}

// 將更新後的 VERSION、package.json 與 CHANGELOG.md 併入剛剛的 commit
execSync('git add VERSION package.json CHANGELOG.md', { stdio: 'inherit' })
execSync('git commit --amend --no-edit --no-verify', { stdio: 'inherit' })
