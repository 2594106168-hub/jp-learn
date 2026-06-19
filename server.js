// にほんごラボ 本地服务器
// 用法: set DEEPSEEK_KEY=sk-你的key && node server.js
// 然后访问 http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
// 优先环境变量，其次 .env 文件
let API_KEY = process.env.DEEPSEEK_KEY || '';
if (!API_KEY) {
  try { API_KEY = fs.readFileSync(path.join(__dirname,'.env'),'utf-8').trim(); } catch(e) {}
}
if (API_KEY && API_KEY.includes('=')) {
  // 处理 KEY=value 格式
  API_KEY = API_KEY.split('=').slice(1).join('=').trim();
}

const MIME = {
  '.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.json':'application/json','.png':'image/png','.ico':'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');

  // ===== API Proxy =====
  if (req.url === '/api/deepseek' && req.method === 'POST') {
    if (!API_KEY) {
      res.writeHead(500, {'Content-Type':'application/json'});
      return res.end(JSON.stringify({error:'服务器未配置 DEEPSEEK_KEY 环境变量'}));
    }
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const incomingMessages = JSON.parse(body).messages;
        const apiRes = await fetch('https://api.deepseek.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: incomingMessages,
            max_tokens: 800,
            temperature: 0.7
          })
        });
        const data = await apiRes.json();
        res.writeHead(apiRes.status, {'Content-Type':'application/json'});
        res.end(JSON.stringify(data));
      } catch (e) {
        res.writeHead(500, {'Content-Type':'application/json'});
        res.end(JSON.stringify({error:'API调用失败: '+e.message}));
      }
    });
    return;
  }

  // ===== Static Files =====
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = filePath.split('?')[0]; // strip query
  const fullPath = path.join(__dirname, filePath);

  // Security check
  if (!fullPath.startsWith(__dirname)) { res.writeHead(403); return res.end(); }

  try {
    const data = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath);
    res.writeHead(200, {'Content-Type': MIME[ext] || 'text/plain;charset=utf-8'});
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(500); return res.end('Server error');
  }
});

server.listen(PORT, () => {
  console.log(`🎌 にほんごラボ 运行在 http://localhost:${PORT}`);
  if (!API_KEY) {
    console.log('⚠️  未设置 DEEPSEEK_KEY 环境变量，AI功能不可用');
    console.log('⚠️  用法: set DEEPSEEK_KEY=sk-你的key && node server.js');
  } else {
    console.log('✅ DeepSeek API 已配置，AI功能可用');
  }
});
