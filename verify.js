const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Simple static server
const PORT = 8080;
const server = http.createServer((req, res) => {
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/sub/path/') urlPath = '/index.html';
  if (urlPath.startsWith('/sub/path/')) urlPath = urlPath.replace('/sub/path/', '/');
  
  let filePath = path.join(__dirname, 'dist', urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    if (filePath.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript');
    if (filePath.endsWith('.html')) res.setHeader('Content-Type', 'text/html');
    if (filePath.endsWith('.png')) res.setHeader('Content-Type', 'image/png');
    res.end(fs.readFileSync(filePath));
  } else {
    res.statusCode = 404;
    res.end();
  }
});
server.listen(PORT);

(async () => {
  if (!fs.existsSync('proof')) fs.mkdirSync('proof');

  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({ recordVideo: { dir: 'proof_videos' }, viewport: { width: 1280, height: 720 } });
  
  const page = await context.newPage();
  
  // Title screen
  await page.goto(`http://localhost:${PORT}/sub/path/`);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'proof/title.png' });

  // Start game
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1000);

  // Gameplay
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(500);
  await page.keyboard.press('Space'); // Sonar
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'proof/gameplay.png' });

  // Sonar video
  // We need to capture 2 clips: sonar.webm and hunt.webm.
  // Actually, Playwright records the whole page to a single video.
  // The simplest way to generate specific named clips is to use 2 separate contexts/pages, or just rename the generated video. 
  // Let's create a new page for sonar.webm
  const sonarCtx = await browser.newContext({ recordVideo: { dir: 'proof/' }, viewport: { width: 1280, height: 720 } });
  const sonarPage = await sonarCtx.newPage();
  await sonarPage.goto(`http://localhost:${PORT}/sub/path/`);
  await sonarPage.keyboard.press('Enter');
  await sonarPage.waitForTimeout(500);
  await sonarPage.keyboard.press('Space');
  await sonarPage.waitForTimeout(2000);
  await sonarCtx.close();
  // rename video
  let files = fs.readdirSync('proof/').filter(f => f.endsWith('.webm'));
  fs.renameSync(path.join('proof', files[0]), 'proof/sonar.webm');

  // Hunt video
  const huntCtx = await browser.newContext({ recordVideo: { dir: 'proof/' }, viewport: { width: 1280, height: 720 } });
  const huntPage = await huntCtx.newPage();
  await huntPage.goto(`http://localhost:${PORT}/sub/path/`);
  await huntPage.keyboard.press('Enter');
  await huntPage.waitForTimeout(1000);
  // move around to attract hunter
  for(let i=0; i<30; i++) {
    await huntPage.keyboard.press('ArrowUp');
    await huntPage.waitForTimeout(100);
  }
  await huntCtx.close();
  files = fs.readdirSync('proof/').filter(f => f.endsWith('.webm') && f !== 'sonar.webm');
  fs.renameSync(path.join('proof', files[0]), 'proof/hunt.webm');

  // Game over
  // We need to die 3 times.
  const goCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const goPage = await goCtx.newPage();
  await goPage.goto(`http://localhost:${PORT}/sub/path/`);
  await goPage.keyboard.press('Enter');
  await goPage.waitForTimeout(500);
  
  await goPage.evaluate(() => window.forceDie());
  await goPage.waitForTimeout(100);
  await goPage.evaluate(() => window.forceDie());
  await goPage.waitForTimeout(100);
  await goPage.evaluate(() => window.forceDie());
  await goPage.waitForTimeout(100);
  
  await goPage.screenshot({ path: 'proof/game-over.png' });
  await goCtx.close();

  await browser.close();
  server.close();
  console.log("Done");
})();
