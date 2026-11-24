const fs = require('node:fs');

// Playwright is not vendored. Resolve it from PLAYWRIGHT_MODULE, then a local
// install, so the checks run on any machine that has it installed.
function requirePlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright', 'playwright-core'].filter(Boolean);
  for (const name of candidates) {
    try { return require(name); } catch {}
  }
  throw new Error(
    '未找到 Playwright。请在本机安装 playwright 或 playwright-core，或用 PLAYWRIGHT_MODULE 指向已安装的位置。'
  );
}

// Prefer an explicit browser, then the common system Chrome/Edge locations.
// Returning undefined lets Playwright use its own bundled Chromium.
function resolveBrowser() {
  if (process.env.BROWSER_EXECUTABLE) return process.env.BROWSER_EXECUTABLE;
  const paths = process.platform === 'win32'
    ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return paths.find(file => { try { return fs.existsSync(file); } catch { return false; } });
}

module.exports = { requirePlaywright, resolveBrowser };
