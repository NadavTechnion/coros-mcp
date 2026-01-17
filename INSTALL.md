# Installation Guide

## Global Installation

### Option 1: Install from npm (when published)

```bash
npm install -g coros-mcp-server
```

### Option 2: Install from source (for development)

```bash
# Clone or navigate to the project directory
cd /path/to/Coros\ MCP

# Build the project
npm install
npm run build

# Link globally
npm link
```

## Usage After Installation

Once installed globally, you can use the command `coros-mcp-server` from anywhere.

### For MCP Clients (Claude Desktop, Gemini CLI)

Add to your MCP client configuration:

**Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "coros": {
      "command": "coros-mcp-server"
    }
  }
}
```

**Gemini CLI**:

```json
{
  "mcpServers": {
    "coros": {
      "command": "coros-mcp-server"
    }
  }
}
```

No need to specify the full path - just use `coros-mcp-server`!

## First-Time Setup

After installing and configuring in your MCP client:

1. Start your MCP client (Claude Desktop or Gemini CLI)
2. Ask the AI: "Login to my Coros account"
3. Browser opens automatically at http://localhost:8111
4. Enter your credentials
5. Tell the AI: "I'm logged in"
6. Start using the tools!

## Uninstall

```bash
npm uninstall -g coros-mcp-server
```

Or if installed via `npm link`:

```bash
npm unlink -g coros-mcp-server
```
