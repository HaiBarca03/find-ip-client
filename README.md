# nest-test-find-ip

Service NestJS thu thập đồng thời **IPv4** và **IPv6** của người dùng (dual-stack probing) khi mở link từ **Zalo OA** hoặc trình duyệt web.

---

## 1. Nguyên lý hoạt động

Khi trình duyệt chỉ gửi **1 request** tới server, kết nối TCP/HTTP chỉ đi qua **IPv4 hoặc IPv6** (tùy thiết bị và mạng ưu tiên giao thức nào). Để lấy được **cả 2 địa chỉ cùng lúc**:

1. Người dùng bấm vào link `GET /r/:code` (ví dụ gắn trong tin nhắn Zalo OA kèm `?zuid=...`).
2. Server ghi nhận trước thông tin ban đầu (`initialIp`, `query`, `userAgent`) với một `visitId` duy nhất và trả về trang HTML gọn nhẹ (không redirect sang web khác).
3. Script [probe.js](src/modules/tracking/tracking.renderer.ts) chạy trên trình duyệt / Zalo WebView gọi **song song 2 endpoint tách biệt** trong giới hạn `PROBE_TIMEOUT_MS`:
   - `IPV4_PROBE_URL`: endpoint chỉ chạy **IPv4** (bản ghi DNS `A`).
   - `IPV6_PROBE_URL`: endpoint chỉ chạy **IPv6** (bản ghi DNS `AAAA`).
4. Trình duyệt gửi kết quả (`ipv4`, `ipv6`, `probeLatencyMs`, lỗi nếu có) về `POST /api/tracking/collect` để cập nhật vào đúng bản ghi `visitId`, sau đó hiển thị trạng thái hoàn tất tại chỗ.

---

## 2. Danh sách Endpoints

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/` | Trang Dashboard test trực quan (tự chạy probe v4/v6 và hiển thị bảng logs) |
| `GET` | `/r/:code` | Trang thu thập IPv4 + IPv6 (lưu toàn bộ query params, không redirect) |
| `POST` | `/api/tracking/collect` | Nhận và validate kết quả IPv4/IPv6 từ client (`CollectTrackingDto`) |
| `GET` | `/api/tracking/logs` | Lấy danh sách logs (`?limit=20&offset=0&code=...`) |
| `GET` | `/api/ip` | Endpoint tự host đọc IP thực tế từ HTTP request |
| `GET` | `/api/ip/v4` | Ép kết nối IPv4 (trả HTTP `400` `IPV4_REQUIRED` nếu nhận IPv6) |
| `GET` | `/api/ip/v6` | Ép kết nối IPv6 (trả HTTP `400` `IPV6_REQUIRED` nếu nhận IPv4) |
| `GET` | `/health` | Health check (`status`, `uptimeSeconds`, `totalLogs`) |

Thứ tự ưu tiên đọc IP ở backend ([ip-extractor.ts](src/common/utils/ip-extractor.ts)):
`cf-connecting-ip` -> `true-client-ip` -> `fastly-client-ip` -> `x-forwarded-for` -> `x-real-ip` -> `x-client-ip` -> `req.ip` -> `socket.remoteAddress` (tự bỏ port và prefix `::ffff:`).

---

## 3. Cách dùng & Chạy Local

### Yêu cầu
- Node.js `>= 20`
- `pnpm`

### Cài đặt & chạy
```bash
pnpm install --config.strict-dep-builds=false
cp .env.example .env
pnpm start:dev
```

### Biến môi trường (`.env`)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | Port server lắng nghe |
| `TRUST_PROXY` | `true` | Tin proxy headers (`x-forwarded-for`, `cf-connecting-ip`...) |
| `ALLOWED_ORIGINS` | `*` | Danh sách origin được phép CORS (phân tách dấu `,`) |
| `IPV4_PROBE_URL` | `https://api4.ipify.org?format=json` | URL endpoint IPv4-only |
| `IPV6_PROBE_URL` | `https://api6.ipify.org?format=json` | URL endpoint IPv6-only |
| `PROBE_TIMEOUT_MS` | `1500` | Timeout (ms) cho mỗi request đo IP |

### Kiểm tra nhanh
- Mở `http://localhost:3000/` trên trình duyệt để xem IPv4, IPv6, Initial Server-Seen IP và bảng logs.
- Mở `http://localhost:3000/r/demo?zuid=test_user` để test luồng link capture không redirect.
- Chạy kiểm tra code:
  ```bash
  pnpm run typecheck
  pnpm run build
  pnpm test
  ```

---

## 4. Cách tích hợp

### A. Tích hợp vào tin nhắn Zalo OA

1. **Gắn link vào nút bấm / tin nhắn OA / ZNS:**
   ```text
   https://<domain-cua-ban>/r/oa-campaign?zuid=<zalo_user_id>&utm_source=zalo_oa&msg_id=<ma_tin>
   ```
   Toàn bộ query params (`zuid`, `utm_source`, `msg_id`...) sẽ được tự động lưu vào trường `query` của bản ghi visit.

2. **Test trước khi ghép vào OA thật:**
   - Sau khi deploy lên HTTPS, tự gửi link `/r/demo?zuid=test_01` qua tin nhắn Zalo cá nhân rồi mở bằng điện thoại (dùng **4G/5G** và **Wi-Fi**).
   - App Zalo sẽ mở Zalo WebView tại trang `/r/demo`, chạy probe và hiện *"Hoàn tất!"* mà không nhảy sang trang web khác.
   - Mở `https://<domain-cua-ban>/api/tracking/logs` để kiểm tra log đã có đủ `query.zuid`, `ipv4`, `ipv6`, `userAgent`.

3. **Mở rộng khi nối dữ liệu đơn hàng / Ads (Meta CAPI / GA4):**
   - Dùng `zuid` để gắn với hồ sơ khách hàng từ Zalo OA Webhook.
   - Trường hợp khách đi từ **Ads -> Web -> Zalo OA** (bị mất tham số giữa chừng), có thể đối chiếu log theo `(ipv4 = ... OR ipv6 = ...)` trong khoảng thời gian gần nhất + `userAgent` để quy kết về click quảng cáo ban đầu.

### B. Tích hợp từ Web FE khác (Next.js / React / Vue)

Nếu muốn nhúng logic đo 2 IP trực tiếp vào một trang Web FE có sẵn (không dùng trang `/r/:code`):

1. Thêm domain Web FE vào `ALLOWED_ORIGINS` trên backend (ví dụ `ALLOWED_ORIGINS=https://upbeauty.vn`).
2. Ở Web FE, gọi song song 2 probe URL rồi gửi về `POST https://<api-domain>/api/tracking/collect`:

```ts
async function probe(url: string, timeoutMs = 1500): Promise<{ ip?: string; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'no-store', signal: controller.signal });
    if (!res.ok) return { error: `http_${res.status}` };
    const data = await res.json();
    return data?.ip ? { ip: String(data.ip).trim() } : { error: 'empty_ip' };
  } catch (err) {
    return { error: err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'fetch_failed' };
  } finally {
    clearTimeout(timer);
  }
}

export async function collectDualStackIp(code: string) {
  const startedAt = performance.now();
  const [v4, v6] = await Promise.all([
    probe('https://v4-api.domain.com/api/ip/v4'),
    probe('https://v6-api.domain.com/api/ip/v6'),
  ]);

  await fetch('https://api.domain.com/api/tracking/collect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      code,
      ipv4: v4.ip,
      ipv6: v6.ip,
      v4Error: v4.error,
      v6Error: v6.error,
      probeLatencyMs: Math.round(performance.now() - startedAt),
    }),
  });
}
```

---

## 5. Cách triển khai Production

### Phương án 1: Deploy nhanh lên Render (phù hợp staging / test thực tế trên 4G/5G)

1. Tạo **Web Service** (Node) trỏ tới repo GitHub.
2. Cấu hình:
   - **Build Command:**
     ```bash
     pnpm install --frozen-lockfile --config.strict-dep-builds=false && pnpm build
     ```
   - **Start Command:**
     ```bash
     pnpm start:prod
     ```
   - **Health Check Path:** `/health`
3. Thêm Environment Variables trên Render:
   ```env
   TRUST_PROXY=true
   ALLOWED_ORIGINS=*
   IPV4_PROBE_URL=https://api4.ipify.org?format=json
   IPV6_PROBE_URL=https://api6.ipify.org?format=json
   PROBE_TIMEOUT_MS=1500
   ```
4. **Lưu ý:**
   - Gói Free của Render sleep sau 15 phút không có traffic (cold start ~30–50s); production thật nên dùng gói Always-on.
   - Tên miền `*.onrender.com` chạy qua proxy dual-stack, nên khi test trên Render hãy giữ `api4.ipify.org` và `api6.ipify.org`.

### Phương án 2: Production chuẩn — Tự host `v4.` & `v6.` (không phụ thuộc `ipify`)

Nên chuyển sang tự host khi chạy traffic lớn hoặc cần tốc độ ổn định từ Việt Nam/Singapore, tránh bị AdBlock chặn domain ngoài:

1. **Hạ tầng yêu cầu:** Server / VPS / Cloud Load Balancer có **cả IPv4 public và IPv6 public**, mở HTTPS (port `443`) cho cả 2 subdomain.
2. **Cấu hình DNS** (tắt Cloudflare Proxy — chọn **DNS-only** để Cloudflare không phát cả A và AAAA lên cùng 1 subdomain):
   - `v4-api.domain.com` -> chỉ tạo **bản ghi `A`** trỏ về IPv4 của server.
   - `v6-api.domain.com` -> chỉ tạo **bản ghi `AAAA`** trỏ về IPv6 của server.
   - `track.domain.com` -> domain chính phục vụ `/r/:code` (có thể bật Cloudflare Proxy bình thường).
3. **Cấu hình Nginx / Reverse Proxy** trỏ cả 2 subdomain `v4-api.` và `v6-api.` về cùng app NestJS này (đảm bảo proxy giữ nguyên `cf-connecting-ip` / `x-forwarded-for` / `x-real-ip` và cấp SSL cho cả 2 subdomain).
4. **Cập nhật `.env` trên server:**
   ```env
   TRUST_PROXY=true
   ALLOWED_ORIGINS=https://track.domain.com
   IPV4_PROBE_URL=https://v4-api.domain.com/api/ip/v4
   IPV6_PROBE_URL=https://v6-api.domain.com/api/ip/v6
   PROBE_TIMEOUT_MS=1200
   ```

### Checklist trước khi vận hành Production lâu dài
- **Thay lưu trữ in-memory:** [TrackingRepository](src/modules/tracking/tracking.repository.ts) hiện lưu tối đa `1000` bản ghi trong RAM để chạy POC không cần DB; cần chuyển sang **PostgreSQL** hoặc **Redis** để không mất dữ liệu khi restart/scale nhiều pod.
- **Bảo vệ & chống giả mạo:** Bổ sung rate limit (`@nestjs/throttler`) cho `/api/tracking/collect` và `/r/:code`. Nếu cần chống giả mạo IP tuyệt đối từ client, cho `/api/ip/v4` và `/api/ip/v6` nhận kèm `visitId` (hoặc token ký HMAC) để server tự ghi nhận IP trực tiếp từ request thay vì nhận `ipv4`/`ipv6` từ body của `/api/tracking/collect`.
- **Bảo mật endpoint logs:** Đặt auth guard / API key cho `GET /api/tracking/logs` và `GET /` trước khi mở public trên môi trường thật.
