# Discord OAuth2 Callback Server cho Render.com

Server xử lý Discord OAuth2 callback cho Plants vs Zombies game - chạy 24/7 miễn phí.

## 🚀 Deploy lên Render.com (Miễn phí)

### Bước 1: Push code lên GitHub

```bash
cd discord-callback-server-render
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/discord-callback-server.git
git push -u origin main
```

### Bước 2: Deploy trên Render

1. Vào https://dashboard.render.com
2. Click **"New +"** → **"Web Service"**
3. Connect GitHub repository của bạn
4. Cấu hình:
   - **Name**: `discord-callback-pvz` (hoặc tên bạn thích)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: `Free`
5. Click **"Create Web Service"**

### Bước 3: Lấy URL

Sau khi deploy xong, Render sẽ cho bạn URL dạng:
```
https://discord-callback-pvz.onrender.com
```

### Bước 4: Cập nhật Discord App

1. Vào https://discord.com/developers/applications/1576318967323299870
2. OAuth2 → Redirects
3. Thêm: `https://discord-callback-pvz.onrender.com/callback`
4. Save Changes

### Bước 5: Cập nhật game code

Trong file `DiscordAuthService.cs`, đổi:
```csharp
private const string REDIRECT_URI = "https://discord-callback-pvz.onrender.com/callback";
```

## 📋 Endpoints

- `GET /` - Trang chủ (health check visual)
- `GET /callback?code=XXX` - OAuth2 callback
- `GET /health` - JSON health check

## 🌐 Lợi ích Render.com

✅ **Miễn phí** (750 giờ/tháng = 24/7)  
✅ **HTTPS tự động** với SSL  
✅ **Tự động deploy** khi push GitHub  
✅ **Logs & monitoring** miễn phí  
✅ **Không cần credit card**  

## ⚠️ Lưu ý Render Free Plan

- Server **ngủ sau 15 phút không dùng**
- **Wake up mất ~30 giây** lần đầu
- Giải pháp: Dùng UptimeRobot hoặc cron-job.org để ping mỗi 10 phút

## 🔧 Test local

```bash
npm install
npm start
# Mở: http://localhost:3000
```

## 📞 Keep-alive (Tùy chọn)

Thêm cron job ping endpoint mỗi 10 phút:
- Vào https://cron-job.org
- Tạo job mới: `GET https://discord-callback-pvz.onrender.com/health`
- Schedule: Mỗi 10 phút

Hoặc dùng UptimeRobot miễn phí.
