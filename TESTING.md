# Coros MCP Server - Testing Guide

## Prerequisites

✅ Package built: `npm run build`  
✅ Globally linked: `npm link`  
✅ Command available: `coros-mcp-server`

## Test 1: Verify Global Installation

```bash
# Check if command is available
which coros-mcp-server

# Should output something like:
# /usr/local/bin/coros-mcp-server
```

## Test 2: Test the Login Flow (Browser-Based)

### Step 1: Start the MCP server manually

```bash
coros-mcp-server
```

This will start the server and wait for MCP client connections via stdio.

**Note:** The server won't show much output - it communicates via stdio protocol.

### Step 2: Test with MCP Inspector (Recommended)

Install MCP Inspector:

```bash
npx @modelcontextprotocol/inspector coros-mcp-server
```

This will:

1. Start the MCP Inspector web interface
2. Connect to your coros-mcp-server
3. Let you test all tools interactively

**In the Inspector:**

1. Click on "login" tool
2. Click "Run Tool"
3. Browser should open to http://localhost:8111
4. Enter your Coros credentials
5. Click "Login & Save"
6. Return to Inspector and try other tools

## Test 3: Test Individual Tools

### Using MCP Inspector:

**Test login:**

- Tool: `login`
- Parameters: (none)
- Expected: Browser opens, you login, credentials saved

**Test get_recent_activities:**

- Tool: `get_recent_activities`
- Parameters: `{ "limit": 5 }`
- Expected: JSON array of your recent activities

**Test get_profile:**

- Tool: `get_profile`
- Parameters: (none)
- Expected: Your profile with HR zones, pace zones

**Test get_evolab_metrics:**

- Tool: `get_evolab_metrics`
- Parameters: (none)
- Expected: Fitness scores, recovery data

**Test get_sport_types:**

- Tool: `get_sport_types`
- Parameters: (none)
- Expected: Mapping of sport type IDs to names

**Test get_activity_details:**

- Tool: `get_activity_details`
- Parameters: `{ "labelId": "YOUR_ACTIVITY_ID", "sportType": 103 }`
- Expected: Detailed activity data with laps, zones, weather

## Test 4: Test with Claude Desktop

### Configuration

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or equivalent:

```json
{
  "mcpServers": {
    "coros": {
      "command": "coros-mcp-server"
    }
  }
}
```

### Restart Claude Desktop

Close and reopen Claude Desktop completely.

### Test Conversation Flow

**Test 1: Login**

```
You: "I want to login to my Coros account"
Claude: [Opens browser, gives instructions]
You: [Complete login in browser]
You: "I'm logged in"
Claude: "Great! What would you like to know about your Coros data?"
```

**Test 2: Get Activities**

```
You: "Show me my last 5 runs"
Claude: [Uses get_recent_activities with sportType filter]
```

**Test 3: Get Training Zones**

```
You: "What are my heart rate training zones?"
Claude: [Uses get_profile, shows HR zones]
```

**Test 4: Get Fitness Metrics**

```
You: "How's my fitness and recovery?"
Claude: [Uses get_evolab_metrics]
```

## Test 5: Test with Gemini CLI

### Configuration

Add to your Gemini CLI settings:

```json
{
  "mcpServers": {
    "coros": {
      "command": "coros-mcp-server"
    }
  }
}
```

### Test Similar Queries

Same as Claude Desktop tests above.

## Test 6: Verify Credential Storage

```bash
# Check if credentials file exists
ls -la ~/.config/coros-mcp/credentials.json

# Check file permissions (should be 600)
stat -f "%A %N" ~/.config/coros-mcp/credentials.json  # macOS
# or
stat -c "%a %n" ~/.config/coros-mcp/credentials.json  # Linux

# Should show: 600
```

## Test 7: Test Error Handling

### Test without login:

1. Delete credentials: `rm ~/.config/coros-mcp/credentials.json`
2. Try to use `get_recent_activities`
3. Expected: Error message directing you to use login tool

### Test with wrong credentials:

1. Use login tool with incorrect password
2. Expected: Authentication error in browser

### Test port conflict:

1. Start something on port 8111: `python3 -m http.server 8111`
2. Try login tool
3. Expected: Error about port in use

## Troubleshooting

### Command not found

```bash
# Re-link the package
cd "/home/dhivakar_kd/VSProjects/Coros MCP"
npm link
```

### Server not responding

```bash
# Check if server is running
ps aux | grep coros-mcp-server

# Kill if stuck
pkill -f coros-mcp-server
```

### Browser doesn't open

- Manually visit: http://localhost:8111
- Check if port 8111 is available

### Credentials not saving

```bash
# Check directory exists and has correct permissions
ls -la ~/.config/coros-mcp/

# Recreate if needed
mkdir -p ~/.config/coros-mcp
chmod 700 ~/.config/coros-mcp
```

## Success Criteria

✅ `coros-mcp-server` command works globally  
✅ Login tool opens browser automatically  
✅ Credentials save to ~/.config/coros-mcp/  
✅ All 8 tools return data successfully  
✅ Works in MCP Inspector  
✅ Works in Claude Desktop or Gemini CLI  
✅ Error messages are clear and helpful

## Quick Test Script

Run this to test basic functionality:

```bash
# 1. Verify installation
which coros-mcp-server

# 2. Test with MCP Inspector
npx @modelcontextprotocol/inspector coros-mcp-server

# 3. In Inspector:
#    - Test login tool
#    - Test get_recent_activities
#    - Test get_profile
```

That's it! If all tests pass, your Coros MCP server is ready for production use! 🎉
