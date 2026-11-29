// Discord OAuth2 Callback Server for Render.com
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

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
    </body>
    </html>
  `);
});

// Callback endpoint
app.get('/callback', (req, res) => {
  const { code, error, error_description } = req.query;

  if (error) {
    res.status(400).send(`
      <html>
      <head>
        <title>Login Failed</title>
        <meta charset="utf-8">
      </head>
      <body style="font-family: Arial; text-align: center; padding-top: 100px; background: #ff5252; color: white; min-height: 100vh;">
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
      <body style="font-family: Arial; text-align: center; padding-top: 100px; background: #ff9800; color: white; min-height: 100vh;">
        <h1>⚠️ Thiếu authorization code</h1>
        <p>Vui lòng thử lại từ game.</p>
      </body>
      </html>
    `);
    return;
  }

  // Hiển thị trang loading với code
  res.status(200).send(`
    <html>
    <head>
      <title>Discord Login - Processing</title>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Segoe UI', Arial, sans-serif; 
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
        .spinner {
          width: 60px;
          height: 60px;
          margin: 0 auto 30px;
          border: 6px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        h1 { font-size: 36px; margin-bottom: 20px; }
        p { font-size: 18px; opacity: 0.9; }
        .code-box {
          margin-top: 30px;
          padding: 20px;
          background: rgba(0,0,0,0.3);
          border-radius: 10px;
          font-family: 'Courier New', monospace;
          font-size: 14px;
          word-break: break-all;
          cursor: pointer;
          transition: background 0.3s;
        }
        .code-box:hover {
          background: rgba(0,0,0,0.5);
        }
        .copy-btn {
          margin-top: 15px;
          padding: 10px 20px;
          background: #4CAF50;
          border: none;
          border-radius: 5px;
          color: white;
          font-size: 16px;
          cursor: pointer;
          transition: background 0.3s;
        }
        .copy-btn:hover {
          background: #45a049;
        }
        .copy-btn:active {
          transform: scale(0.95);
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="spinner"></div>
        <h1>⏳ Đang xử lý...</h1>
        <p>Game đang xác thực với Discord...</p>
        <div class="code-box" onclick="copyCode()">
          <strong>Authorization Code:</strong><br>
          <span id="code">${code}</span>
        </div>
        <button class="copy-btn" onclick="copyCode()">📋 Copy Code</button>
        <p style="margin-top: 20px; font-size: 14px; opacity: 0.7;">
          Click vào code hoặc nút Copy để sao chép.<br>
          Trang này sẽ tự động đóng sau 10 giây.
        </p>
      </div>
      <script>
        const code = '${code}';
        
        function copyCode() {
          navigator.clipboard.writeText(code).then(() => {
            const btn = document.querySelector('.copy-btn');
            btn.textContent = '✅ Đã copy!';
            btn.style.background = '#2196F3';
            setTimeout(() => {
              btn.textContent = '📋 Copy Code';
              btn.style.background = '#4CAF50';
            }, 2000);
          }).catch(err => {
            alert('Code: ' + code);
          });
        }
        
        // Gửi code về game qua localStorage (nếu có)
        try {
          localStorage.setItem('discord_code', code);
          localStorage.setItem('discord_code_time', Date.now());
        } catch(e) {}
        
        // Tự động đóng sau 10 giây
        setTimeout(function() { 
          window.close(); 
        }, 10000);
      </script>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Callback URL: http://localhost:${PORT}/callback`);
});
