const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.GRAYBOX_EXHIBITION_URL || 'http://127.0.0.1:4320/exhibition/index.html';
const OUTPUT = path.resolve(__dirname, '../output');
const EXECUTABLE = process.env.BROWSER_EXECUTABLE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(OUTPUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EXECUTABLE });
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(BASE);
  await page.waitForFunction(() => !!window.__grayboxExhibition?.getScene());
  await page.waitForTimeout(150);

  const result = {
    testedAt: new Date().toISOString(),
    criteria: [
      '第一眼看到核心问题，而不是先学习三维导航',
      '主线能说明四个 Mission 的关系',
      '材料档案能说明来源、角色、转译和缺口',
      '每条路径可以在少量点击后抵达正文或材料'
    ],
    paths: {},
    errors
  };

  result.paths.questionFirst = {
    visibleQuestionCards: await page.locator('.question-card').count(),
    sceneOpacity: await page.locator('#scene').evaluate(element => getComputedStyle(element).opacity),
    clicksToFullText: 1
  };
  await page.screenshot({ path: path.join(OUTPUT, 'communication-question-first.png') });
  await page.locator('[data-question-chapter="1"]').click();
  await page.waitForFunction(() => !document.getElementById('reader').hidden);
  result.paths.questionFirst.reachedText = await page.locator('#reader-title').innerText();
  await page.locator('#close-reader').click();

  await page.locator('#route-toggle').click();
  result.paths.mainline = {
    missionNodes: await page.locator('.route-list li').count(),
    visibleIntro: (await page.locator('.route-intro').innerText()).length > 20,
    clicksToMissionObject: 1
  };
  await page.screenshot({ path: path.join(OUTPUT, 'communication-mainline.png') });
  await page.locator('[data-route-chapter="3"]').click();
  await page.waitForFunction(() => window.__grayboxExhibition.state.selectedIndex === 3);
  result.paths.mainline.reachedObject = await page.locator('#work-title').innerText();

  await page.evaluate(() => window.__grayboxExhibition.returnHome());
  await page.locator('#sources-toggle').click();
  result.paths.archive = {
    indexedSources: await page.locator('.source-card').count(),
    clicksToRecord: 1
  };
  await page.locator('[data-source="chamberworks"]').click();
  result.paths.archive.recordFields = await page.locator('#source-record dt').count();
  result.paths.archive.reachedRecord = await page.locator('#source-title').innerText();
  await page.screenshot({ path: path.join(OUTPUT, 'communication-archive.png') });

  result.assessment = {
    recommendedDefault: 'question-first',
    routeRole: 'secondary guided route',
    archiveRole: 'secondary deep research layer',
    conclusion: '问题入口最适合首屏传达立场；主线和档案适合在用户已有兴趣后承担结构与深度。'
  };
  fs.writeFileSync(path.join(OUTPUT, 'communication-test-result.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
