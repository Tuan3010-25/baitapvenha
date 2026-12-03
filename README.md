# BÀI TẬP LỚN – LẬP TRÌNH WEB

| | |
|---|---|
| **Họ và tên** | Nghiêm Văn Tuấn |
| **Mã sinh viên** | K235480106076 |
| **Lớp** | K59KMT.K01 |
| **Học phần** | Lập trình Web |
| **Tên miền** | tuan25tnut.id.vn |
| **Website 1** | https://web1.tuan25tnut.id.vn |
| **Website 2 + API** | https://web2.tuan25tnut.id.vn · https://web2.tuan25tnut.id.vn/api/tacke |

## Cấu trúc dự án

```
BTL_Web_NghiemVanTuan_K235480106076/
├── docker-compose.yml        # nginx, nodered, mariadb, phpmyadmin, cloudflared
├── .env.example              # mẫu biến môi trường (token tunnel, mật khẩu DB)
├── nginx/conf.d/default.conf # virtual host + reverse proxy
├── nodered/data/flows.json   # flow API /api/tacke
├── web1/index.html           # Website 1 (tĩnh)
├── web2/{index.html,style.css,app.js}  # Website 2 (gọi API bằng fetch)
└── images/                   # ảnh minh chứng
```

---

# BÀI TẬP 1: HẠ TẦNG MÁY CHỦ VÀ ĐA TÊN MIỀN

## Bước 1. Cài môi trường Linux bằng WSL2
Sử dụng **WSL2** (Windows Subsystem for Linux) làm môi trường Linux – PowerShell quyền Admin:
```powershell
wsl --install
wsl --set-default-version 2
wsl -l -v
```
![Cài WSL2](images/1.png)

## Bước 2. Cài Docker và Docker Compose
```bash
sudo apt update && sudo apt install -y ca-certificates curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
docker --version && docker compose version
```
![Docker version](images/2.png)

## Bước 3. Tạo thư mục dự án
```bash
mkdir -p ~/BTL_Web_NghiemVanTuan_K235480106076 && cd ~/BTL_Web_NghiemVanTuan_K235480106076
```
![Thư mục dự án](images/3.png)

## Bước 4. Cấu hình Cloudflare Tunnel
1. Đưa tên miền `tuan25tnut.id.vn` về Cloudflare (đổi Nameserver tại nhà đăng ký).
2. Cloudflare Zero Trust → **Networks → Tunnels → Create a tunnel** (Cloudflared) → sao chép **token**.
3. Thêm các **Public hostname** (Service type HTTP, URL `nginx:80`):

| Hostname | Service |
|---|---|
| web1.tuan25tnut.id.vn | http://nginx:80 |
| web2.tuan25tnut.id.vn | http://nginx:80 |
| nodered.tuan25tnut.id.vn | http://nginx:80 |
| pma.tuan25tnut.id.vn | http://nginx:80 |

4. Tạo file `.env` từ mẫu và dán token:
```bash
cp .env.example .env && nano .env
```
![Tunnel Cloudflare](images/4.png)
![Public hostname](images/5.png)

## Bước 5. `docker-compose.yml`
Xem file [docker-compose.yml](docker-compose.yml). Phần chính:
```yaml
services:
  nginx:       { image: nginx:alpine, ports: ["80:80"], ... }
  nodered:     { image: nodered/node-red:latest, volumes: ["./nodered/data:/data"] }
  mariadb:     { image: mariadb:11, ... }
  phpmyadmin:  { image: phpmyadmin:latest, environment: [PMA_HOST=mariadb] }
  cloudflared: { image: cloudflare/cloudflared:latest, command: tunnel --no-autoupdate run }
```
Khởi chạy:
```bash
sudo chown -R 1000:1000 nodered/data      # cấp quyền cho Node-RED
docker compose up -d
docker compose ps
```
![docker compose ps](images/2.png)

## Bước 6. Cấu hình Nginx – 02 Virtual Host
File `nginx/conf.d/default.conf` (rút gọn):
```nginx
server {
    listen 80;
    server_name web1.tuan25tnut.id.vn;
    root /usr/share/nginx/html/web1;
    index index.html;
}
server {
    listen 80;
    server_name web2.tuan25tnut.id.vn;
    root /usr/share/nginx/html/web2;
    index index.html;
}
```
Kiểm tra và nạp lại:
```bash
docker exec nginx_tuan nginx -t && docker exec nginx_tuan nginx -s reload
```
![nginx -t](images/7.png)

## Bước 7. Website
- `web1/index.html`: trang giới thiệu thông tin sinh viên.
- `web2/index.html`: trang thông tin sinh viên + bảng dữ liệu từ API.

## Bước 8. Kết quả trên tên miền thật
![Website 1](images/8.png)
![Website 2](images/9.png)
![phpMyAdmin](images/10.png)

## Tổng kết và bài học kinh nghiệm – Bài 1
*(Viết lại theo lỗi thực tế bạn gặp; gợi ý bên dưới)*
- **Lỗi quyền thư mục Node-RED** (`EACCES`): khắc phục `chown -R 1000:1000 nodered/data`.
- **Lỗi 502 Bad Gateway / Error 1033**: tunnel chưa chạy hoặc sai service; kiểm tra `docker compose logs cloudflared` và dùng URL `nginx:80` (tên service, không dùng `localhost`).
- **Nginx báo không tìm thấy host**: sai `server_name` hoặc chưa tạo Public hostname tương ứng.
- **Kiến thức rút ra**: container giao tiếp bằng tên service trong mạng Compose; Cloudflare Tunnel công khai dịch vụ không cần mở cổng/IP tĩnh; Virtual host phân biệt site theo header `Host`.

---

# BÀI TẬP 2: XÂY DỰNG VÀ TÍCH HỢP API

## Bước 1. Truy cập Node-RED
Mở `https://nodered.tuan25tnut.id.vn` (hoặc `http://localhost:1880`).
![Node-RED](images/11.png)

![Node-RED](images/12.png)

## Bước 2. Flow API `GET /api/tacke`
Flow gồm 3 node: **http in** (`GET /api/tacke`) → **function** → **http response**. File: `nodered/data/flows.json` (tự nạp khi khởi động; hoặc *Import* thủ công).

Thuật toán (function node): lọc sinh viên có `money >= min` (tham số `?min=`), sắp xếp giảm dần theo `money`, tính tổng, trung bình, người cao nhất.
```javascript
const min = Number(msg.req.query.min) || 0;
const dssv = all.filter(s => s.money >= min).sort((a, b) => b.money - a.money);
const tong = dssv.reduce((t, s) => t + s.money, 0);
msg.statusCode = 200;
msg.headers = {"Content-Type": "application/json; charset=utf-8"};
msg.payload = { ok: 1, msg: "thành công", dssv, tong,
  trungbinh: dssv.length ? Math.round(tong / dssv.length) : 0,
  caonhat: dssv.length ? dssv[0].name : null };
return msg;
```
![Flow Node-RED](images/13.png)

JSON phản hồi:
```json
{
  "ok": 1,
  "msg": "thành công",
  "dssv": [
    {"name": "Linh", "money": 789},
    {"name": "Nghiêm Văn Tuấn", "money": 500}
  ],
  "tong": 1289, "trungbinh": 645, "caonhat": "Linh"
}
```
![API trên trình duyệt](images/15.png)

## Bước 3. Reverse proxy `/api/` → Node-RED
```nginx
location /api/ {
    proxy_pass http://nodered:1880/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```
Vì web và API **cùng origin** (`https://web2.tuan25tnut.id.vn`) và JS gọi bằng đường dẫn tương đối nên không gặp lỗi CORS hay Mixed Content.
```bash
docker exec nginx_tuan nginx -t && docker exec nginx_tuan nginx -s reload
curl https://web2.tuan25tnut.id.vn/api/tacke
```
![curl API](images/14.png)

## Bước 4. Frontend dùng `fetch`
Trích `web2/app.js`:
```javascript
const res = await fetch(`/api/tacke?min=${encodeURIComponent(min)}`);
const data = await res.json();
data.dssv.forEach((sv, i) => { /* render dòng bảng */ });
```
![Kết quả Website 2](images/18.png)
![DevTools Network](images/19.png)

## Tổng kết và bài học kinh nghiệm – Bài 2
*(Viết lại theo lỗi thực tế; gợi ý bên dưới)*
- **404 khi gọi API**: `proxy_pass` thiếu/thừa dấu `/` làm sai đường dẫn; giữ `location /api/` và `proxy_pass .../api/`.
- **CORS / Mixed Content**: gọi API bằng `http://` từ trang `https://` bị chặn → dùng đường dẫn tương đối qua Nginx.
- **Tiếng Việt lỗi font**: đặt header `Content-Type: application/json; charset=utf-8`.
- **Flow không nạp**: kiểm tra quyền `nodered/data` và nhấn *Deploy* sau khi sửa.
- **Kiến thức rút ra**: REST API, reverse proxy, same-origin policy, fetch/async-await, đóng gói bằng Docker Compose.

---

## Chạy nhanh
```bash
git clone <link-repo-github> && cd BTL_Web_NghiemVanTuan_K235480106076
cp .env.example .env     # điền TUNNEL_TOKEN
sudo chown -R 1000:1000 nodered/data
docker compose up -d
```
