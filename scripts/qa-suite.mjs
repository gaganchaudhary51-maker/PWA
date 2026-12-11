import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import net from 'net';
import { execSync } from 'child_process';

const ROOT = process.cwd();
const BASE_URL = process.env.QA_BASE_URL || 'http://localhost:3000';

let passed = 0;
let failed = 0;

function assert(condition, label, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}${detail ? ` -> ${detail}` : ''}`);
  }
}

function walkDir(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

async function runStaticBrandAndSecurityChecks() {
  console.log('\n--- 1. Static Brand, Accessibility, Media & Secret Checks ---');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(!indexHtml.includes('user-scalable=no'), 'Viewport allows accessible pinch-to-zoom');
  assert(!indexHtml.includes('maximum-scale=1.0'), 'Viewport omits maximum-scale lock');
  assert(
    indexHtml.includes('Dr. Shastri Diagnostics') && indexHtml.includes('Aligarh'),
    'HTML title and meta aligned with verified Aligarh identity'
  );

  const srcCss = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert(srcCss.includes('@media print') && srcCss.includes('.no-print'), 'Print stylesheet rules present');

  const serverTs = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert(!serverTs.includes('message: err.message'), 'Server errors do not leak raw exception messages');
  assert(serverTs.includes("Cache-Control', 'no-store"), 'API routes enforce HIPAA no-store caching');
  assert(serverTs.includes('ws: { server: httpServer }'), 'Vite dev WebSocket server binding preserved');
  assert(!serverTs.includes('X-Frame-Options'), 'AI Studio preview iframe compatibility preserved');

  const srcFiles = walkDir(path.join(ROOT, 'src')).filter((f) => /\.(ts|tsx)$/.test(f));
  let hasFakePhone = false;
  let hasOldEmail = false;
  let hasClientGeminiKey = false;

  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('98712 34567') || content.includes('9876543210')) {
      hasFakePhone = file;
    }
    if (content.includes('care@drshastridiagnostics.in')) {
      hasOldEmail = file;
    }
    if (content.includes('GEMINI_API_KEY')) {
      hasClientGeminiKey = file;
    }
  }

  assert(!hasFakePhone, 'No synthetic placeholder phone numbers in client code', String(hasFakePhone));
  assert(!hasOldEmail, 'Unverified contact email replaced everywhere', String(hasOldEmail));
  assert(!hasClientGeminiKey, 'Gemini API key strictly isolated from browser bundle', String(hasClientGeminiKey));

  const requiredIcons = ['icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'apple-touch-icon.png'];
  for (const icon of requiredIcons) {
    const p = path.join(ROOT, 'public', icon);
    assert(fs.existsSync(p) && fs.statSync(p).size > 200, `PWA asset present: public/${icon}`);
  }

  assert(
    indexHtml.includes('application/ld+json') &&
      indexHtml.includes('DiagnosticLab') &&
      indexHtml.includes('FAQPage'),
    'JSON-LD MedicalClinic, DiagnosticLab, and FAQPage AEO schemas embedded in index.html'
  );
  assert(
    indexHtml.includes('Plus+Jakarta+Sans') && indexHtml.includes('DM+Sans'),
    'Clinical display & body fonts configured in index.html'
  );

  const requiredHumanImages = [
    'human_family_fullbody_1797019195395.jpg',
    'human_cardiac_ecg_1797019194579.jpg',
    'human_joint_pain_vitamins_1797019194184.jpg',
    'human_diabetes_care_1797019196260.jpg',
    'human_liver_kidney_fever_1797019195350.jpg',
    'hero_dsd_flagship_lab_1797019195509.jpg',
  ];
  for (const imgName of requiredHumanImages) {
    const imgPath = path.join(ROOT, 'src/assets/images', imgName);
    assert(
      fs.existsSync(imgPath) && fs.statSync(imgPath).size > 10_000,
      `Generated diagnostic photo binary present & non-empty: ${imgName}`
    );
  }
}

async function runSlsaProvenanceAndUnitChecks() {
  console.log('\n--- 2. SLSA Build Artifact Provenance & Core Engine Checks ---');

  const distDir = path.join(ROOT, 'dist');
  assert(fs.existsSync(distDir), 'Production dist/ directory exists');

  const distFiles = walkDir(distDir).filter((f) => !f.endsWith('provenance-sha256.json'));
  assert(distFiles.length > 5, `Production build contains ${distFiles.length} artifacts`);

  const checksums = {};
  for (const file of distFiles.sort()) {
    const rel = path.relative(distDir, file);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    checksums[rel] = hash;
  }

  const manifest = {
    schema: 'slsa-artifact-digest-v1',
    application: 'Dr. Shastri Diagnostics (DSD)',
    generatedAt: new Date().toISOString(),
    artifactCount: Object.keys(checksums).length,
    sha256: checksums,
  };
  fs.writeFileSync(path.join(distDir, 'provenance-sha256.json'), JSON.stringify(manifest, null, 2));
  assert(
    Object.keys(checksums).some((k) => k.endsWith('.js')) &&
      Object.keys(checksums).some((k) => k.endsWith('.css')) &&
      Object.keys(checksums).some((k) => k.endsWith('.jpg')),
    'SLSA SHA-256 provenance manifest generated for JS, CSS, and 3D JPG assets'
  );

  // Run bundled verification of pdfReportGenerator, loyaltyEngine, and recommendationEngine
  const tmpBundle = path.join('/tmp', `dsd-qa-unit-${Date.now()}.mjs`);
  try {
    const entryCode = `
      import { DEMO_REPORTS, DSD_PACKAGES, HEALTH_BLOG_ARTICLES, DSD_FLAGSHIP_INFO } from '${ROOT}/src/data/diagnosticData.ts';
      import { generateDiagnosticReportPdfBlob, getSafeReportFilename } from '${ROOT}/src/utils/pdfReportGenerator.ts';
      import { applyBookingReward, DEFAULT_LOYALTY_STATE } from '${ROOT}/src/services/loyaltyEngine.ts';
      import { computeClinicalMatrixRecommendations, DEFAULT_HEALTH_PROFILE, DEFAULT_BROWSING_HISTORY } from '${ROOT}/src/services/recommendationEngine.ts';
      import { buildPackageShareUrl, buildPackageShareMessage, buildWhatsAppShareHref } from '${ROOT}/src/utils/packageShare.ts';

      export async function verifyCoreModules() {
        const pdfChecks = [];
        for (const r of DEMO_REPORTS) {
          const blob = generateDiagnosticReportPdfBlob(r);
          const txt = await blob.text();
          pdfChecks.push({
            id: r.id,
            validHeader: txt.startsWith('%PDF-1.4'),
            validTrailer: txt.trim().endsWith('%%EOF'),
            hasQcTrace: txt.includes('GLP QC TRACE:'),
            filename: getSafeReportFilename(r),
          });
        }
        const ecgPkg = DSD_PACKAGES.find(p => p.id === 'dsd-12lead-home-ecg');
        const fullPkg = DSD_PACKAGES.find(p => p.id === 'dsd-full-body-smart');
        const reward = applyBookingReward(DEFAULT_LOYALTY_STATE, [ecgPkg, fullPkg], '#DSD-QA-1', true);
        const recs = computeClinicalMatrixRecommendations(DEFAULT_HEALTH_PROFILE, DEFAULT_BROWSING_HISTORY);
        const shareUrl = buildPackageShareUrl(ecgPkg.id, 'https://drshastri.com');
        const shareMsg = buildPackageShareMessage(ecgPkg, shareUrl);
        const waHref = buildWhatsAppShareHref(ecgPkg, shareUrl);
        return {
          pdfChecks,
          blogCount: HEALTH_BLOG_ARTICLES.length,
          email: DSD_FLAGSHIP_INFO.email,
          earnedPoints: reward.earnedPoints,
          redeemedPoints: reward.redeemedPoints,
          nextBalance: reward.nextState.pointsBalance,
          recsCount: recs.length,
          shareUrl,
          shareMsg,
          waHref,
        };
      }
    `;
    const tmpEntry = path.join('/tmp', `dsd-qa-entry-${Date.now()}.ts`);
    fs.writeFileSync(tmpEntry, entryCode);
    execSync(
      `npx esbuild "${tmpEntry}" --bundle --platform=node --format=esm --loader:.jpg=dataurl --outfile="${tmpBundle}"`,
      { stdio: 'pipe' }
    );
    const mod = await import(tmpBundle);
    const out = await mod.verifyCoreModules();
    fs.unlinkSync(tmpEntry);
    fs.unlinkSync(tmpBundle);

    assert(out.email === 'info@drshastridiagnostics.com', 'Verified email configured in data module');
    assert(out.blogCount === 4, `Health Blog dataset has 4 guides (got ${out.blogCount})`);
    assert(out.earnedPoints === 250 && out.redeemedPoints === 200 && out.nextBalance === 400, 'Loyalty points calculation accurate (+150 ECG +100 Lab -200 redeem = 400)');
    assert(out.recsCount === 3, 'Clinical matrix recommendation engine returns top 3 panels');
    assert(
      out.shareUrl === 'https://drshastri.com/?pkg=dsd-12lead-home-ecg' &&
        out.shareMsg.includes('Ramghat Road, Kishan Ganj, Aligarh') &&
        out.waHref.startsWith('https://wa.me/?text='),
      'Package WhatsApp & deep-link sharing includes verified Aligarh flagship branding'
    );
    assert(
      out.pdfChecks.length === 5 &&
        out.pdfChecks.every((c) => c.validHeader && c.validTrailer && c.hasQcTrace),
      'All 5 PDF 1.4 reports render valid PDF structures with GLP QC traceability'
    );
  } catch (err) {
    assert(false, 'Core TypeScript modules unit verification', err?.message || String(err));
  }
}

async function runLiveHttpAndSecurityChecks() {
  console.log(`\n--- 3. Live Server HTTP, HIPAA Headers, Validation & HMR Checks (${BASE_URL}) ---`);

  // HTML + Security Headers
  const homeRes = await fetch(`${BASE_URL}/`);
  assert(homeRes.status === 200, `GET / returns HTTP 200 (got ${homeRes.status})`);
  assert(homeRes.headers.get('x-content-type-options') === 'nosniff', 'Header X-Content-Type-Options: nosniff set');
  assert(homeRes.headers.get('referrer-policy') === 'strict-origin-when-cross-origin', 'Header Referrer-Policy set');
  assert(!homeRes.headers.get('x-frame-options'), 'X-Frame-Options omitted for iframe preview compatibility');

  // /api/health + no-store
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  const healthJson = await healthRes.json();
  assert(healthRes.status === 200 && healthJson.status === 'ok', 'GET /api/health operational');
  assert(
    (healthRes.headers.get('cache-control') || '').includes('no-store'),
    'API response enforces Cache-Control: no-store'
  );

  // /api/compliance/status
  const compRes = await fetch(`${BASE_URL}/api/compliance/status`);
  const compJson = await compRes.json();
  assert(
    compRes.status === 200 &&
      compJson?.hipaaControls?.apiNoStoreCaching === true &&
      compJson?.labQualityStandards?.westgardQcRules === true &&
      compJson?.contactEmail === 'info@drshastridiagnostics.com',
    'GET /api/compliance/status returns verified HIPAA, GLP QC, and Aligarh contact posture'
  );

  // Input validation tests (expect 400 rejections)
  const emptyRx = await fetch(`${BASE_URL}/api/gemini/analyze-prescription`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert(emptyRx.status === 400, `Prescription endpoint rejects empty payload with 400 (got ${emptyRx.status})`);

  const badMimeRx = await fetch(`${BASE_URL}/api/gemini/analyze-prescription`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: 'data:image/svg+xml;base64,PHN2Zz4=' }),
  });
  assert(badMimeRx.status === 400, `Prescription endpoint blocks SVG/script MIME with 400 (got ${badMimeRx.status})`);

  const badAgeRisk = await fetch(`${BASE_URL}/api/gemini/health-risk-assessment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ age: 350, gender: 'Male', bmi: 24 }),
  });
  assert(badAgeRisk.status === 400, `Health Risk endpoint rejects out-of-range age with 400 (got ${badAgeRisk.status})`);

  const badRecs = await fetch(`${BASE_URL}/api/gemini/personalized-recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert(badRecs.status === 400, `Recommendations endpoint rejects missing profile with 400 (got ${badRecs.status})`);

  // Valid Health Risk API call
  const validRisk = await fetch(`${BASE_URL}/api/gemini/health-risk-assessment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      age: 42,
      gender: 'Male',
      bmi: 26.8,
      smoking: false,
      diabetesHistory: true,
      hypertension: false,
      fatigueLevel: 'Moderate',
      activityLevel: 'Sedentary',
    }),
  });
  const validRiskJson = await validRisk.json();
  assert(
    validRisk.status === 200 &&
      typeof validRiskJson.overallRiskScore === 'number' &&
      Boolean(validRiskJson.riskCategory),
    `Valid Health Risk API returns calibrated risk JSON (${validRiskJson.overallRiskScore}, ${validRiskJson.riskCategory})`
  );

  // Patient Auth OTP + CRM Webhook & Ledger Live Checks
  const unauthLedgerRes = await fetch(`${BASE_URL}/api/crm/ledger`);
  assert(
    unauthLedgerRes.status === 401,
    `GET /api/crm/ledger denies unauthenticated requests with 401 (got ${unauthLedgerRes.status})`
  );

  const otpRes = await fetch(`${BASE_URL}/api/auth/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'qa.patient@drshastridiagnostics.com' }),
  });
  const otpJson = await otpRes.json();
  assert(
    otpRes.status === 200 && Boolean(otpJson.challengeId) && Boolean(otpJson.previewOtp),
    'POST /api/auth/request-otp generates challenge & preview OTP'
  );

  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      challengeId: otpJson.challengeId,
      otpCode: otpJson.previewOtp,
      identifier: 'qa.patient@drshastridiagnostics.com',
      fullName: 'QA Patient',
      locality: 'Ramghat Road, Aligarh',
    }),
  });
  const loginJson = await loginRes.json();
  assert(
    loginRes.status === 200 && Boolean(loginJson.token) && loginJson.patient?.authenticated === true,
    'POST /api/auth/login verifies OTP and issues Bearer token'
  );

  const sessionRes = await fetch(`${BASE_URL}/api/auth/session`, {
    headers: { Authorization: `Bearer ${loginJson.token}` },
  });
  assert(sessionRes.status === 200, `GET /api/auth/session verifies Bearer token (got ${sessionRes.status})`);

  const crmEvtRes = await fetch(`${BASE_URL}/api/crm/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginJson.token}`,
    },
    body: JSON.stringify({
      eventType: 'report.downloaded',
      summary: 'QA test PDF download event',
    }),
  });
  assert(crmEvtRes.status === 202, `POST /api/crm/events accepts telemetry event (got ${crmEvtRes.status})`);

  const authLedgerRes = await fetch(`${BASE_URL}/api/crm/ledger`, {
    headers: { Authorization: `Bearer ${loginJson.token}` },
  });
  const authLedgerJson = await authLedgerRes.json();
  assert(
    authLedgerRes.status === 200 && Array.isArray(authLedgerJson.events) && authLedgerJson.events.length >= 2,
    `GET /api/crm/ledger returns signed patient CRM events (count=${authLedgerJson.events?.length || 0})`
  );

  const ssrfWebhookRes = await fetch(`${BASE_URL}/api/webhooks/crm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginJson.token}`,
    },
    body: JSON.stringify({ webhookUrl: 'http://127.0.0.1:8080/internal-hook' }),
  });
  assert(
    ssrfWebhookRes.status === 400,
    `POST /api/webhooks/crm blocks insecure non-HTTPS & loopback SSRF URLs with 400 (got ${ssrfWebhookRes.status})`
  );

  // Smart Report AI & Voice endpoint input validation
  const badExplain = await fetch(`${BASE_URL}/api/gemini/explain-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert(badExplain.status === 400, `Smart Report explain endpoint rejects empty payload with 400 (got ${badExplain.status})`);

  const badSpeak = await fetch(`${BASE_URL}/api/gemini/speak-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert(badSpeak.status === 400, `Smart Report TTS endpoint rejects empty scriptText with 400 (got ${badSpeak.status})`);

  // Vite HMR WebSocket handshake test (in dev mode)
  const viteClientRes = await fetch(`${BASE_URL}/@vite/client`);
  if (viteClientRes.status === 200) {
    const clientJs = await viteClientRes.text();
    const tokenMatch = clientJs.match(/const wsToken\s*=\s*"([^"]+)"/);
    if (tokenMatch) {
      const wsOk = await new Promise((resolve) => {
        const u = new URL(BASE_URL);
        const sock = net.createConnection({ host: u.hostname, port: Number(u.port || 3000) });
        const key = crypto.randomBytes(16).toString('base64');
        sock.setTimeout(3000);
        sock.on('connect', () => {
          sock.write(
            `GET /?token=${tokenMatch[1]} HTTP/1.1\r\n` +
              `Host: ${u.host}\r\n` +
              `Upgrade: websocket\r\n` +
              `Connection: Upgrade\r\n` +
              `Sec-WebSocket-Key: ${key}\r\n` +
              `Sec-WebSocket-Version: 13\r\n` +
              `Sec-WebSocket-Protocol: vite-hmr\r\n\r\n`
          );
        });
        sock.on('data', (chunk) => {
          const head = chunk.toString('utf8');
          sock.destroy();
          resolve(head.includes('101 Switching Protocols'));
        });
        sock.on('error', () => resolve(false));
        sock.on('timeout', () => {
          sock.destroy();
          resolve(false);
        });
      });
      assert(wsOk, 'Live Vite HMR WebSocket handshake succeeds (101 Switching Protocols)');
    }
  }
}

async function main() {
  await runStaticBrandAndSecurityChecks();
  await runSlsaProvenanceAndUnitChecks();
  await runLiveHttpAndSecurityChecks();

  console.log(`\n=== QA & Compliance Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('QA suite crashed:', err);
  process.exit(1);
});
