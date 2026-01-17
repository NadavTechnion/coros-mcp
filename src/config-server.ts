import express from 'express';
import path from 'path';
import { ConfigManager } from './lib/config-manager.js';

const app = express();
const configManager = new ConfigManager();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static HTML page
app.get('/', (req, res) => {
    const hasCredentials = configManager.hasCredentials();
    const credentials = hasCredentials ? configManager.loadCredentials() : null;

    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Coros MCP Configuration</title>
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
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            max-width: 500px;
            width: 100%;
            padding: 40px;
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
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 20px;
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
            padding: 12px 16px;
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            font-size: 14px;
            transition: all 0.3s ease;
        }

        input:focus, select:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .btn {
            width: 100%;
            padding: 14px;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            margin-top: 10px;
        }

        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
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
            background: #f8f9fa;
            border-left: 4px solid #667eea;
            padding: 16px;
            border-radius: 4px;
            margin-top: 20px;
            font-size: 13px;
            color: #666;
        }

        .info-box strong {
            color: #333;
        }

        .message {
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 20px;
            display: none;
        }

        .message.show {
            display: block;
        }

        .message.success {
            background: #d4edda;
            color: #155724;
        }

        .message.error {
            background: #f8d7da;
            color: #721c24;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🏃 Coros MCP Configuration</h1>
        <p class="subtitle">Configure your Coros credentials for the MCP server</p>

        ${hasCredentials ? `
        <div class="status success">
            ✅ Credentials configured and saved
        </div>
        ` : `
        <div class="status warning">
            ⚠️ No credentials found. Please configure below.
        </div>
        `}

        <div id="message" class="message"></div>

        <form id="configForm">
            <div class="form-group">
                <label for="apiUrl">API Region</label>
                <select id="apiUrl" name="apiUrl" required>
                    <option value="https://teamapi.coros.com" ${credentials?.apiUrl === 'https://teamapi.coros.com' ? 'selected' : ''}>America</option>
                    <option value="https://teameuapi.coros.com" ${credentials?.apiUrl === 'https://teameuapi.coros.com' ? 'selected' : ''}>Europe</option>
                    <option value="https://teamcnapi.coros.com" ${credentials?.apiUrl === 'https://teamcnapi.coros.com' ? 'selected' : ''}>China</option>
                </select>
            </div>

            <div class="form-group">
                <label for="email">Email</label>
                <input type="email" id="email" name="email" placeholder="your-email@example.com" value="${credentials?.email || ''}" required>
            </div>

            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" placeholder="Your Coros password" value="${credentials?.password || ''}" required>
            </div>

            <button type="submit" class="btn btn-primary">💾 Save Credentials</button>
        </form>

        ${hasCredentials ? `
        <button onclick="deleteCredentials()" class="btn btn-danger">🗑️ Delete Credentials</button>
        ` : ''}

        <div class="info-box">
            <strong>📁 Storage Location:</strong><br>
            ${configManager.getConfigPath()}<br><br>
            <strong>🔒 Security:</strong> Credentials are stored locally with restricted file permissions (600).
        </div>
    </div>

    <script>
        const form = document.getElementById('configForm');
        const messageDiv = document.getElementById('message');

        function showMessage(text, type) {
            messageDiv.textContent = text;
            messageDiv.className = 'message show ' + type;
            setTimeout(() => {
                messageDiv.className = 'message';
            }, 5000);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const data = {
                apiUrl: formData.get('apiUrl'),
                email: formData.get('email'),
                password: formData.get('password')
            };

            try {
                const response = await fetch('/save', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (response.ok) {
                    showMessage('✅ Credentials saved successfully!', 'success');
                    setTimeout(() => location.reload(), 1500);
                } else {
                    showMessage('❌ Error: ' + result.error, 'error');
                }
            } catch (error) {
                showMessage('❌ Failed to save credentials', 'error');
            }
        });

        async function deleteCredentials() {
            if (!confirm('Are you sure you want to delete your stored credentials?')) {
                return;
            }

            try {
                const response = await fetch('/delete', {
                    method: 'POST'
                });

                if (response.ok) {
                    showMessage('✅ Credentials deleted successfully!', 'success');
                    setTimeout(() => location.reload(), 1500);
                } else {
                    showMessage('❌ Failed to delete credentials', 'error');
                }
            } catch (error) {
                showMessage('❌ Failed to delete credentials', 'error');
            }
        }
    </script>
</body>
</html>
  `);
});

// Save credentials endpoint
app.post('/save', (req, res) => {
    try {
        const { apiUrl, email, password } = req.body;

        if (!apiUrl || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        configManager.saveCredentials({ apiUrl, email, password });
        res.json({ success: true });
    } catch (error) {
        console.error('Error saving credentials:', error);
        res.status(500).json({ error: 'Failed to save credentials' });
    }
});

// Delete credentials endpoint
app.post('/delete', (req, res) => {
    try {
        configManager.deleteCredentials();
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting credentials:', error);
        res.status(500).json({ error: 'Failed to delete credentials' });
    }
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`\n🚀 Coros MCP Configuration Server`);
    console.log(`📝 Open in your browser: http://localhost:${PORT}`);
    console.log(`📁 Config will be saved to: ${configManager.getConfigPath()}\n`);
});
