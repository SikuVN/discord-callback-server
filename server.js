// Discord OAuth2 Callback Server for Render.com
const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 3000;

// In-memory storage cho codes (production nên dùng Redis)
const codeStorage = new Map();

// Auto-cleanup codes sau 5 phút
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, data] of codeStorage.entries()) {
    if (now - data.timestamp > 5 * 60 * 1000) { // 5 phút
      codeStorage.delete(sessionId);
    }
  }
}, 60000); // Check mỗi phút

// Enable CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Root endpoint
app.get('/', (req, res) => {
  res.send(`
    <html>
    <head>
      <title>Discord OAuth2 Server</title>
      <meta charset="utf-8">
    </head>
    <body style="font-family: Arial; text-align: center; padding-top: 100px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; min-height: 100vh;">
      <h1>🎮 Discord OAuth2 Server</h1>
      <p>Server đang chạy bình thường!</p>
      <p style="margin-top: 20px; font-size: 14px; opacity: 0.7;">
        Plants vs Zombies - Discord Login Handler
      </p>
      <p style="margin-top: 10px; font-size: 12px; opacity: 0.5;">
        Active sessions: ${codeStorage.size}
      </p>
    </body>
    </html>
  `);
});

// API: Lấy code bằng session ID
app.get('/api/get-code/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  if (!sessionId) {
    return res.status(400).json({ error: 'Missing session ID' });
  }

  const data = codeStorage.get(sessionId);
  
  if (data) {
    // Xóa code sau khi lấy (one-time use)
    codeStorage.delete(sessionId);
    return res.json({ 
      success: true, 
      code: data.code,
      timestamp: data.timestamp
    });
  } else {
    return res.json({ 
      success: false, 
      message: 'No code found or expired' 
    });
  }
});

// Callback endpoint
app.get('/callback', (req, res) => {
  const { code, error, error_description, state } = req.query;

  if (error) {
    res.status(400).send(`
      <html>
      <head>
        <title>Login Failed</title>
        <meta charset="utf-8">
      </head>
      <body style="font-family: 'Comic Sans MS', cursive, sans-serif; text-align: center; padding-top: 100px; background: #ff5252; color: white; min-height: 100vh;">
        <h1>❌ Đăng nhập thất bại</h1>
        <p>${error_description || error}</p>
        <p style="margin-top: 20px; font-size: 14px;">
          <a href="/" style="color: white;">← Quay lại trang chủ</a>
        </p>
      </body>
      </html>
    `);
    return;
  }

  if (!code) {
    res.status(400).send(`
      <html>
      <head>
        <title>Missing Code</title>
        <meta charset="utf-8">
      </head>
      <body style="font-family: 'Comic Sans MS', cursive, sans-serif; text-align: center; padding-top: 100px; background: #ff9800; color: white; min-height: 100vh;">
        <h1>⚠️ Thiếu authorization code</h1>
        <p>Vui lòng thử lại từ game.</p>
      </body>
      </html>
    `);
    return;
  }

// Callback endpoint
app.get('/callback', async (req, res) => {
  const { code, error, error_description, state } = req.query;

  if (error) {
    res.status(400).send(`
      <html>
      <head>
        <title>Login Failed</title>
        <meta charset="utf-8">
      </head>
      <body style="font-family: 'Comic Sans MS', cursive, sans-serif; text-align: center; padding-top: 100px; background: #ff5252; color: white; min-height: 100vh;">
        <h1>❌ Đăng nhập thất bại</h1>
        <p>${error_description || error}</p>
        <p style="margin-top: 20px; font-size: 14px;">
          <a href="/" style="color: white;">← Quay lại trang chủ</a>
        </p>
      </body>
      </html>
    `);
    return;
  }

  if (!code) {
    res.status(400).send(`
      <html>
      <head>
        <title>Missing Code</title>
        <meta charset="utf-8">
      </head>
      <body style="font-family: 'Comic Sans MS', cursive, sans-serif; text-align: center; padding-top: 100px; background: #ff9800; color: white; min-height: 100vh;">
        <h1>⚠️ Thiếu authorization code</h1>
        <p>Vui lòng thử lại từ game.</p>
      </body>
      </html>
    `);
    return;
  }

  // Lưu code vào storage với session ID
  const sessionId = state || 'default';
  codeStorage.set(sessionId, {
    code: code,
    timestamp: Date.now()
  });

  // Thử lấy user info từ Discord API (optional - nếu thất bại thì vẫn hiển thị trang success)
  let username = 'Player';
  let avatarUrl = 'https://cdn.discordapp.com/embed/avatars/0.png';
  let discriminator = '';

  try {
    // Exchange code for token
    const params = new URLSearchParams();
    params.append('client_id', '1576318967323299870');
    params.append('client_secret', 'hzfTFWc_N6qUy242FfjvrvcVsqDMXmH8');
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', 'https://discord-callback-server.onrender.com/callback');

    const tokenResponse = await axios.post('https://discord.com/api/oauth2/token', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const accessToken = tokenResponse.data.access_token;

    // Get user info
    const userResponse = await axios.get('https://discord.com/api/users/@me', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });

    const user = userResponse.data;
    username = user.username;
    discriminator = user.discriminator !== '0' ? `#${user.discriminator}` : '';
    
    if (user.avatar) {
      avatarUrl = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`;
    }

    console.log(`✅ User logged in: ${username}${discriminator}`);
  } catch (err) {
    console.error('❌ Failed to fetch user info:', err.message);
    // Continue anyway - sẽ dùng default avatar
  }

  // Hiển thị trang success với avatar
  res.status(200).send(`
    <html>
    <head>
      <title>Discord Login - Success</title>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Comic Sans MS', 'Comic Sans', cursive, sans-serif; 
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }
        .container {
          text-align: center;
          animation: fadeIn 0.5s ease-in;
          max-width: 600px;
          padding: 20px;
        }
        .success-icon {
          width: 100px;
          height: 100px;
          margin: 0 auto 20px;
          background: rgba(76, 175, 80, 0.3);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: bounce 0.6s ease-in-out;
        }
        .success-icon svg {
          width: 50px;
          height: 50px;
          stroke: #4CAF50;
          stroke-width: 5;
          fill: none;
          stroke-linecap: round;
        }
        .avatar-container {
          width: 120px;
          height: 120px;
          margin: 20px auto;
          border-radius: 50%;
          overflow: hidden;
          border: 5px solid rgba(255,255,255,0.4);
          box-shadow: 0 8px 32px rgba(0,0,0,0.3);
          animation: avatarZoom 0.8s ease-in-out;
        }
        .avatar-container img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .username {
          font-size: 32px;
          font-weight: bold;
          margin: 15px 0;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        h1 { 
          font-size: 48px; 
          margin: 20px 0;
          text-shadow: 3px 3px 6px rgba(0,0,0,0.3);
          font-weight: bold;
        }
        .pvz-text {
          font-size: 28px;
          font-weight: bold;
          color: #FFD700;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
          margin: 15px 0;
        }
        p { 
          font-size: 20px; 
          opacity: 0.9; 
          margin-top: 10px; 
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 100% { transform: scale(1); }
          30% { transform: scale(1.2); }
          50% { transform: scale(0.9); }
          70% { transform: scale(1.1); }
        }
        @keyframes avatarZoom {
          0% { transform: scale(0) rotate(-180deg); }
          50% { transform: scale(1.15) rotate(10deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="success-icon">
          <svg viewBox="0 0 24 24">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        
        <div class="avatar-container">
          <img src="${avatarUrl}" alt="Discord Avatar" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'">
        </div>
        
        <div class="username">${username}${discriminator}</div>
        
        <h1>✅ Đăng nhập thành công!</h1>
        <div class="pvz-text">🌻 Plants vs Zombies 🧟</div>
        <p>Chào mừng bạn quay lại!</p>
        <p style="margin-top: 30px; font-size: 16px; opacity: 0.7;">
          Trang này sẽ tự động đóng sau 5 giây.<br>
          Bạn có thể đóng tab này ngay.
        </p>
      </div>
      <script>
        setTimeout(function() { window.close(); }, 5000);
      </script>
    </body>
    </html>
  `);
});
          100% { transform: scale(1) rotate(0deg); }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="success-icon">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </div>
        <div class="avatar-container">
          <img src="${avatarUrl}" alt="Discord Avatar" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'">
        </div>
        <div class="username">${username}</div>
        <h1>✅ Đăng nhập thành công!</h1>
        <p>Chào mừng đến với Plants vs Zombies!</p>
        <p style="margin-top: 30px; font-size: 14px; opacity: 0.7;">
          Game đang xử lý...<br>
          Trang này sẽ tự động đóng sau 5 giây.<br>
          Bạn có thể đóng tab này.
        </p>
      </div>
      <script>
        setTimeout(function() { 
          window.close(); 
        }, 5000);
      </script>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    activeSessions: codeStorage.size
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Callback URL: http://localhost:${PORT}/callback`);
});
