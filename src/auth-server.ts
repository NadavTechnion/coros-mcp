import express from 'express';
import { ConfigManager } from './lib/config-manager.js';
import { CorosClient } from './lib/coros-client.js';
import open from 'open';

const app = express();
const PORT = 3000;
const configManager = new ConfigManager();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve the login page
app.get('/', (req, res) => {
    const hasCredentials = configManager.hasCredentials();

    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Coros MCP - Authentication</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        
        .container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            padding: 40px;
            max-width: 500px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        }
        
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 28px;
        }
        
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 14px;
        }
        
        .status {
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 25px;
            font-size: 14px;
        }
        
        .status.success {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        
        .status.warning {
            background: #fff3cd;
            color: #856404;
            border: 1px solid #ffeaa7;
        }
        
        .form-group {
            margin-bottom: 20px;
        }
        
        label {
            display: block;
            margin-bottom: 8px;
            color: #333;
            font-weight: 500;
            font-size: 14px;
        }
        
        input, select {
            width: 100%;
            padding: 12px 15px;
            border: 2px solid #e0e0e0;
            border-radius: 10px;
            font-size: 14px;
            transition: all 0.3s ease;
            background: white;
        }
        
        input:focus, select:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        
        .button-group {
            display: flex;
            gap: 10px;
            margin-top: 25px;
        }
        
        button {
            flex: 1;
            padding: 14px 20px;
            border: none;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
        }
        
        .btn-secondary {
            background: #f5f5f5;
            color: #666;
        }
        
        .btn-secondary:hover {
            background: #e0e0e0;
        }
        
        .btn-danger {
            background: #dc3545;
            color: white;
        }
        
        .btn-danger:hover {
            background: #c82333;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(220, 53, 69, 0.3);
        }
        
        .info-box {
            background: #e7f3ff;
            border-left: 4px solid #2196F3;
            padding: 15px;
            margin-top: 20px;
            border-radius: 5px;
            font-size: 13px;
            color: #0c5460;
        }
        
        .info-box strong {
            display: block;
            margin-bottom: 5px;
        }
        
        #message {
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 20px;
            display: none;
        }
        
        #message.success {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        
        #message.error {
            background: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🏃 Coros MCP</h1>
        <p class="subtitle">Model Context Protocol Server for Coros Watch Data</p>
        
        ${hasCredentials ? `
            <div class="status success">
                ✅ <strong>Authenticated</strong><br>
                You are currently logged in. You can update your credentials below or delete them.
            </div>
        ` : `
            <div class="status warning">
                ⚠️ <strong>Not Authenticated</strong><br>
                Please enter your Coros credentials to get started.
            </div>
        `}
        
        <div id="message"></div>
        
        <form id="loginForm">
            <div class="form-group">
                <label for="email">Email Address</label>
                <input type="email" id="email" name="email" required placeholder="your-email@example.com">
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" required placeholder="Your Coros password">
            </div>
            
            <div class="form-group">
                <label for="apiUrl">API Region</label>
                <select id="apiUrl" name="apiUrl">
                    <option value="https://teamapi.coros.com">🌎 America</option>
                    <option value="https://teameuapi.coros.com">🌍 Europe</option>
                    <option value="https://teamcnapi.coros.com">🌏 China</option>
                </select>
            </div>
            
            <div class="button-group">
                <button type="submit" class="btn-primary">
                    ${hasCredentials ? '🔄 Update Credentials' : '🔐 Login & Save'}
                </button>
                ${hasCredentials ? '<button type="button" id="deleteBtn" class="btn-danger">🗑️ Delete</button>' : ''}
            </div>
        </form>
        
        <div class="info-box">
            <strong>📁 Storage Location:</strong>
            ${configManager.getConfigPath()}
        </div>
    </div>
    
    <script>
        const form = document.getElementById('loginForm');
        const messageDiv = document.getElementById('message');
        const deleteBtn = document.getElementById('deleteBtn');
        
        function showMessage(text, type) {
            messageDiv.textContent = text;
            messageDiv.className = type;
            messageDiv.style.display = 'block';
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
        }
        
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);
            
            try {
                const response = await fetch('/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showMessage('✅ ' + result.message, 'success');
                    setTimeout(() => location.reload(), 1500);
                } else {
                    showMessage('❌ ' + result.message, 'error');
                }
            } catch (error) {
                showMessage('❌ Failed to save credentials: ' + error.message, 'error');
            }
        });
        
        if (deleteBtn) {
            deleteBtn.addEventListener('click', async () => {
                if (!confirm('Are you sure you want to delete your saved credentials?')) {
                    return;
                }
                
                try {
                    const response = await fetch('/delete', {
                        method: 'POST'
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        showMessage('✅ Credentials deleted', 'success');
                        setTimeout(() => location.reload(), 1500);
                    } else {
                        showMessage('❌ Failed to delete credentials', 'error');
                    }
                } catch (error) {
                    showMessage('❌ Error: ' + error.message, 'error');
                }
            });
        }
    </script>
</body>
</html>
    `);
});

// Handle login
app.post('/login', async (req, res) => {
    try {
        const { email, password, apiUrl } = req.body;

        if (!email || !password) {
            return res.json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Test the credentials
        const client = new CorosClient({
            apiUrl: apiUrl || 'https://teamapi.coros.com',
            email,
            password
        });

        await client.login();

        // Save credentials
        configManager.saveCredentials({
            apiUrl: apiUrl || 'https://teamapi.coros.com',
            email,
            password
        });

        res.json({
            success: true,
            message: 'Successfully authenticated and saved credentials!'
        });
    } catch (error: any) {
        res.json({
            success: false,
            message: error.message || 'Authentication failed'
        });
    }
});

// Handle delete
app.post('/delete', (req, res) => {
    try {
        configManager.deleteCredentials();
        res.json({
            success: true,
            message: 'Credentials deleted'
        });
    } catch (error: any) {
        res.json({
            success: false,
            message: error.message || 'Failed to delete credentials'
        });
    }
});

// Start server and open browser
const server = app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`\n🚀 Coros MCP Configuration Server`);
    console.log(`📡 Server running at: ${url}`);
    console.log(`\n🌐 Opening browser...`);

    // Open browser automatically
    open(url).catch(() => {
        console.log(`\n⚠️  Could not open browser automatically.`);
        console.log(`Please open this URL manually: ${url}\n`);
    });
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Shutting down server...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});
