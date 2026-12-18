import { escapeHtml } from '../../common/utils/html-escape';
import { AppConfig } from '../../config/app.config';
import { TrackingVisitRecord } from './dto/tracking-log-response.dto';

export function renderRedirectHtml(visit: TrackingVisitRecord, config: AppConfig): string {
  const safeTarget = escapeHtml(visit.targetUrl);
  const safeVisitId = escapeHtml(visit.visitId);
  const safeCode = escapeHtml(visit.code);
  const safeV4Url = escapeHtml(config.ipv4ProbeUrl);
  const safeV6Url = escapeHtml(config.ipv6ProbeUrl);

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Redirecting...</title>
  <link rel="stylesheet" href="/assets/probe.css" />
  <noscript>
    <meta http-equiv="refresh" content="0;url=${safeTarget}" />
  </noscript>
</head>
<body
  class="redirect-body"
  data-mode="redirect"
  data-visit-id="${safeVisitId}"
  data-code="${safeCode}"
  data-v4-url="${safeV4Url}"
  data-v6-url="${safeV6Url}"
  data-timeout-ms="${config.probeTimeoutMs}"
  data-redirect-url="${safeTarget}"
  data-collect-url="/api/tracking/collect"
>
  <main class="redirect-card">
    <div class="spinner" aria-hidden="true"></div>
    <p class="redirect-title">Đang chuyển hướng...</p>
    <p class="redirect-sub">
      Nếu trình duyệt không tự chuyển, bấm vào
      <a href="${safeTarget}">liên kết này</a>.
    </p>
  </main>
  <script src="/assets/probe.js" defer></script>
</body>
</html>`;
}

export function renderDashboardHtml(visit: TrackingVisitRecord, config: AppConfig): string {
  const safeVisitId = escapeHtml(visit.visitId);
  const safeV4Url = escapeHtml(config.ipv4ProbeUrl);
  const safeV6Url = escapeHtml(config.ipv6ProbeUrl);
  const initialIpText = escapeHtml(
    visit.initialIp ? `${visit.initialIp} (IPv${visit.initialIpVersion}, via ${visit.initialIpSource})` : 'N/A',
  );

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Dual-Stack IPv4 &amp; IPv6 Probe Tester</title>
  <link rel="stylesheet" href="/assets/probe.css" />
</head>
<body
  class="dashboard-body"
  data-mode="dashboard"
  data-visit-id="${safeVisitId}"
  data-code="self-test"
  data-v4-url="${safeV4Url}"
  data-v6-url="${safeV6Url}"
  data-timeout-ms="${config.probeTimeoutMs}"
  data-collect-url="/api/tracking/collect"
>
  <div class="container">
    <header class="header">
      <div>
        <h1>Dual-Stack IPv4 &amp; IPv6 Tracking POC</h1>
        <p class="muted">Gọi song song endpoint A (IPv4) và AAAA (IPv6) từ trình duyệt rồi gửi về NestJS.</p>
      </div>
      <div class="actions">
        <button id="reprobe-btn" class="btn btn-primary" type="button">Đo lại IP</button>
        <a class="btn btn-secondary" href="/r/demo?utm_source=test_dashboard">Test Redirect /r/demo</a>
      </div>
    </header>

    <section class="grid">
      <article class="card">
        <span class="label">IPv4 (Probe A)</span>
        <strong id="v4-value" class="value">Đang kiểm tra...</strong>
        <span id="v4-meta" class="meta">${safeV4Url}</span>
      </article>
      <article class="card">
        <span class="label">IPv6 (Probe AAAA)</span>
        <strong id="v6-value" class="value">Đang kiểm tra...</strong>
        <span id="v6-meta" class="meta">${safeV6Url}</span>
      </article>
      <article class="card">
        <span class="label">Initial Server-Seen IP (1-request 302)</span>
        <strong id="initial-value" class="value">${initialIpText}</strong>
        <span id="latency-meta" class="meta">Đang đo latency...</span>
      </article>
    </section>

    <section class="card table-card">
      <div class="table-header">
        <h2>Tracking Logs gần nhất</h2>
        <button id="refresh-logs-btn" class="btn btn-secondary btn-sm" type="button">Làm mới</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Code</th>
              <th>Initial IP</th>
              <th>IPv4</th>
              <th>IPv6</th>
              <th>Latency</th>
            </tr>
          </thead>
          <tbody id="logs-tbody">
            <tr><td colspan="6" class="muted">Đang tải...</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
  <script src="/assets/probe.js" defer></script>
</body>
</html>`;
}

export function renderProbeCss(): string {
  return `:root {
  color-scheme: dark;
  --bg: #0b1020;
  --surface: #131a2e;
  --border: #253052;
  --text: #e8ecf8;
  --muted: #93a1c8;
  --primary: #4f7cff;
  --ok: #34d399;
  --warn: #fbbf24;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
}
.redirect-body {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
}
.redirect-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 28px 32px;
  text-align: center;
  max-width: 420px;
}
.spinner {
  width: 32px;
  height: 32px;
  margin: 0 auto 14px;
  border: 3px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.redirect-title { margin: 0 0 6px; font-weight: 600; }
.redirect-sub { margin: 0; font-size: 14px; color: var(--muted); }
.redirect-sub a { color: var(--primary); }

.container {
  max-width: 1040px;
  margin: 0 auto;
  padding: 32px 20px 48px;
}
.header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}
h1 { margin: 0 0 6px; font-size: 22px; }
h2 { margin: 0; font-size: 16px; }
.muted { color: var(--muted); margin: 0; font-size: 14px; }
.actions { display: flex; gap: 10px; flex-wrap: wrap; }
.btn {
  display: inline-flex;
  align-items: center;
  padding: 9px 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
}
.btn-sm { padding: 6px 10px; font-size: 13px; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-secondary { background: var(--surface); color: var(--text); border-color: var(--border); }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
.value { font-size: 18px; word-break: break-all; }
.value.ok { color: var(--ok); }
.value.warn { color: var(--warn); }
.meta { font-size: 12px; color: var(--muted); word-break: break-all; }
.table-card { gap: 14px; }
.table-header { display: flex; justify-content: space-between; align-items: center; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--border); }
th { color: var(--muted); font-weight: 600; }
`;
}

export function renderProbeJs(): string {
  return `(function () {
  const dataset = document.body.dataset;
  const mode = dataset.mode || 'dashboard';
  const v4Url = dataset.v4Url;
  const v6Url = dataset.v6Url;
  const collectUrl = dataset.collectUrl || '/api/tracking/collect';
  const redirectUrl = dataset.redirectUrl;
  const timeoutMs = Number(dataset.timeoutMs || '1500');

  async function probeIp(url) {
    if (!url) return { ok: false, error: 'missing_url' };
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) {
        return { ok: false, error: 'http_' + response.status };
      }
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await response.json();
        const ip = body && (body.ip || (body.data && body.data.ip));
        return ip ? { ok: true, ip: String(ip).trim() } : { ok: false, error: 'empty_ip' };
      }
      const text = (await response.text()).trim();
      return text ? { ok: true, ip: text } : { ok: false, error: 'empty_ip' };
    } catch (err) {
      const msg = err && err.name === 'AbortError' ? 'timeout' : (err && err.message) || 'fetch_failed';
      return { ok: false, error: String(msg).slice(0, 180) };
    } finally {
      clearTimeout(timer);
    }
  }

  function sendCollect(payload, useBeacon) {
    const json = JSON.stringify(payload);
    if (useBeacon && navigator.sendBeacon) {
      const sent = navigator.sendBeacon(collectUrl, new Blob([json], { type: 'application/json' }));
      if (sent) return Promise.resolve();
    }
    return fetch(collectUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: json,
      keepalive: true,
    }).catch(function () { return undefined; });
  }

  async function runProbes(visitId) {
    const startedAt = performance.now();
    const results = await Promise.all([probeIp(v4Url), probeIp(v6Url)]);
    const v4 = results[0];
    const v6 = results[1];
    const elapsedMs = Math.round(performance.now() - startedAt);

    const payload = {
      code: dataset.code || 'demo',
      probeLatencyMs: elapsedMs,
    };
    if (visitId) payload.visitId = visitId;
    if (v4.ok) payload.ipv4 = v4.ip; else payload.v4Error = v4.error;
    if (v6.ok) payload.ipv6 = v6.ip; else payload.v6Error = v6.error;

    return { payload: payload, v4: v4, v6: v6, elapsedMs: elapsedMs };
  }

  if (mode === 'redirect') {
    const safetyTimer = setTimeout(function () {
      if (redirectUrl) window.location.replace(redirectUrl);
    }, timeoutMs + 250);

    runProbes(dataset.visitId).then(function (result) {
      return sendCollect(result.payload, true);
    }).finally(function () {
      clearTimeout(safetyTimer);
      if (redirectUrl) window.location.replace(redirectUrl);
    });
    return;
  }

  const v4El = document.getElementById('v4-value');
  const v6El = document.getElementById('v6-value');
  const latencyEl = document.getElementById('latency-meta');
  const tbodyEl = document.getElementById('logs-tbody');
  const reprobeBtn = document.getElementById('reprobe-btn');
  const refreshLogsBtn = document.getElementById('refresh-logs-btn');

  function setStatus(el, res) {
    if (!el) return;
    if (res.ok) {
      el.textContent = res.ip;
      el.className = 'value ok';
    } else {
      el.textContent = 'Không lấy được (' + res.error + ')';
      el.className = 'value warn';
    }
  }

  function escapeCell(value) {
    const td = document.createElement('td');
    td.textContent = value == null ? '-' : String(value);
    return td;
  }

  async function loadLogs() {
    if (!tbodyEl) return;
    try {
      const res = await fetch('/api/tracking/logs?limit=20', { cache: 'no-store' });
      const json = await res.json();
      const rows = Array.isArray(json.data) ? json.data : [];
      tbodyEl.innerHTML = '';
      if (rows.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 6;
        td.textContent = 'Chưa có log nào.';
        tr.appendChild(td);
        tbodyEl.appendChild(tr);
        return;
      }
      rows.forEach(function (item) {
        const tr = document.createElement('tr');
        tr.appendChild(escapeCell(new Date(item.createdAt).toLocaleTimeString()));
        tr.appendChild(escapeCell(item.code));
        tr.appendChild(escapeCell(item.initialIp));
        tr.appendChild(escapeCell(item.ipv4));
        tr.appendChild(escapeCell(item.ipv6));
        tr.appendChild(escapeCell(item.probeLatencyMs != null ? item.probeLatencyMs + ' ms' : '-'));
        tbodyEl.appendChild(tr);
      });
    } catch {
      tbodyEl.innerHTML = '<tr><td colspan="6">Lỗi tải logs</td></tr>';
    }
  }

  async function executeDashboardProbe(visitId) {
    if (v4El) { v4El.textContent = 'Đang kiểm tra...'; v4El.className = 'value'; }
    if (v6El) { v6El.textContent = 'Đang kiểm tra...'; v6El.className = 'value'; }
    const result = await runProbes(visitId);
    setStatus(v4El, result.v4);
    setStatus(v6El, result.v6);
    if (latencyEl) latencyEl.textContent = 'Probe latency: ' + result.elapsedMs + ' ms';
    await sendCollect(result.payload, false);
    await loadLogs();
  }

  if (reprobeBtn) {
    reprobeBtn.addEventListener('click', function () {
      executeDashboardProbe(undefined);
    });
  }
  if (refreshLogsBtn) {
    refreshLogsBtn.addEventListener('click', function () {
      loadLogs();
    });
  }

  executeDashboardProbe(dataset.visitId);
})();
`;
}
