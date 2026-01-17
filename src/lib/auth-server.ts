import http from 'http';
import { ConfigManager } from './config-manager.js';
import { CorosClient } from './coros-client.js';

const PORT = 8111;

export interface AuthResult {
    success: boolean;
    message: string;
    url?: string;
}

/**
 * Starts the auth server and returns immediately with the URL
 * The server stays running until credentials are saved or timeout
 */
export function startAuthServer(): Promise<AuthResult> {
    return new Promise((resolve) => {
        const configManager = new ConfigManager();
        let server: http.Server;
        let resolved = false;

        // Timeout after 10 minutes
        const timeout = setTimeout(() => {
            if (!resolved) {
                resolved = true;
                server?.close();
                resolve({
                    success: false,
                    message: 'Authentication timed out after 10 minutes.',
                });
            }
        }, 10 * 60 * 1000);

        const finish = (result: AuthResult) => {
            if (!resolved) {
                resolved = true;
                clearTimeout(timeout);
                setTimeout(() => {
                    server?.close();
                }, 2000);
                resolve(result);
            }
        };

        server = http.createServer(async (req, res) => {
            const url = new URL(req.url || '/', `http://localhost:${PORT}`);

            try {
                if (url.pathname === '/' && req.method === 'GET') {
                    // Serve the login page
                    const hasCredentials = configManager.hasCredentials();
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(getLoginPage(hasCredentials, configManager.getConfigPath()));
                }
                else if (url.pathname === '/login' && req.method === 'POST') {
                    // Handle login
                    let body = '';
                    req.on('data', chunk => { body += chunk; });
                    req.on('end', async () => {
                        try {
                            const data = JSON.parse(body);
                            const { email, password, apiUrl } = data;

                            if (!email || !password) {
                                res.writeHead(200, { 'Content-Type': 'application/json' });
                                res.end(JSON.stringify({
                                    success: false,
                                    message: 'Email and password are required'
                                }));
                                return;
                            }

                            // Test credentials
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

                            res.writeHead(200, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({
                                success: true,
                                message: 'Successfully authenticated and saved credentials!'
                            }));

                            // Don't finish yet - let the user see the success message
                        } catch (error: any) {
                            res.writeHead(200, { 'Content-Type': 'application/json' });
                            res.end(JSON.stringify({
                                success: false,
                                message: error.message || 'Authentication failed'
                            }));
                        }
                    });
                }
                else if (url.pathname === '/delete' && req.method === 'POST') {
                    // Handle delete
                    configManager.deleteCredentials();
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        success: true,
                        message: 'Credentials deleted'
                    }));
                }
                else if (url.pathname === '/status' && req.method === 'GET') {
                    // Check if credentials exist
                    const hasCredentials = configManager.hasCredentials();
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        authenticated: hasCredentials
                    }));
                }
                else {
                    res.writeHead(404, { 'Content-Type': 'text/plain' });
                    res.end('Not Found');
                }
            } catch (err: any) {
                console.error('Auth server error:', err);
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Server error');
            }
        });

        server.listen(PORT, () => {
            const url = `http://localhost:${PORT}`;
            // Return immediately with the URL
            resolve({
                success: true,
                message: 'Auth server started',
                url: url
            });
        });

        server.on('error', (err: any) => {
            if (err.code === 'EADDRINUSE') {
                finish({
                    success: false,
                    message: `Port ${PORT} is already in use. Please close any other applications using this port.`,
                });
            } else {
                finish({
                    success: false,
                    message: `Failed to start auth server: ${err.message}`,
                });
            }
        });
    });
}

function getLoginPage(hasCredentials: boolean, configPath: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Coros MCP - Login</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
        h1 { color: #333; margin-bottom: 10px; font-size: 28px; }
        .subtitle { color: #666; margin-bottom: 30px; font-size: 14px; }
        .status {
            padding: 15px;
            border-radius: 10px;
            margin-bottom: 25px;
            font-size: 14px;
        }
        .status.success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .status.warning { background: #fff3cd; color: #856404; border: 1px solid #ffeaa7; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 8px; color: #333; font-weight: 500; font-size: 14px; }
        input, select {
            width: 100%;
            padding: 12px 15px;
            border: 2px solid #e0e0e0;
            border-radius: 10px;
            font-size: 14px;
            transition: all 0.3s ease;
        }
        input:focus, select:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        button {
            width: 100%;
            padding: 14px 20px;
            border: none;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            margin-top: 10px;
        }
        button:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
        }
        #message {
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 20px;
            display: none;
        }
        #message.success { background: #d4edda; color: #155724; }
        #message.error { background: #f8d7da; color: #721c24; }
        .info-box {
            background: #e7f3ff;
            border-left: 4px solid #2196F3;
            padding: 15px;
            margin-top: 20px;
            border-radius: 5px;
            font-size: 13px;
            color: #0c5460;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🏃 Coros MCP Login</h1>
        <p class="subtitle">Enter your Coros credentials</p>
        
        ${hasCredentials ? `
            <div class="status success">
                ✅ <strong>Already Authenticated</strong><br>
                You can update your credentials below.
            </div>
        ` : `
            <div class="status warning">
                ⚠️ <strong>Not Authenticated</strong><br>
                Please enter your credentials to continue.
            </div>
        `}
        
        <div id="message"></div>
        
        <form id="loginForm">
            <div class="form-group">
                <label for="email">Email</label>
                <input type="email" id="email" name="email" required placeholder="your-email@example.com">
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" required>
            </div>
            
            <div class="form-group">
                <label for="apiUrl">Region</label>
                <select id="apiUrl" name="apiUrl">
                    <option value="https://teamapi.coros.com">🌎 America</option>
                    <option value="https://teameuapi.coros.com">🌍 Europe</option>
                    <option value="https://teamcnapi.coros.com">🌏 China</option>
                </select>
            </div>
            
            <button type="submit">🔐 Login & Save</button>
        </form>
        
        <div class="info-box">
            <strong>💡 Next Step:</strong> After successful login, tell the AI assistant "I'm logged in" to continue.
        </div>
    </div>
    
    <script>
        const form = document.getElementById('loginForm');
        const messageDiv = document.getElementById('message');
        
        function showMessage(text, type) {
            messageDiv.textContent = text;
            messageDiv.className = type;
            messageDiv.style.display = 'block';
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
                    showMessage('✅ ' + result.message + ' You can now tell the AI "I\\'m logged in"', 'success');
                    form.reset();
                } else {
                    showMessage('❌ ' + result.message, 'error');
                }
            } catch (error) {
                showMessage('❌ Failed: ' + error.message, 'error');
            }
        });
    </script>
</body>
</html>`;
}
