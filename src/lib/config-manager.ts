import fs from 'fs';
import path from 'path';
import os from 'os';

export interface CorosCredentials {
    apiUrl: string;
    email: string;
    password: string;
}

export class ConfigManager {
    private configDir: string;
    private configFile: string;

    constructor() {
        // Store config in ~/.config/coros-mcp/
        this.configDir = path.join(os.homedir(), '.config', 'coros-mcp');
        this.configFile = path.join(this.configDir, 'credentials.json');
    }

    /**
     * Ensure config directory exists
     */
    private ensureConfigDir(): void {
        if (!fs.existsSync(this.configDir)) {
            fs.mkdirSync(this.configDir, { recursive: true, mode: 0o700 });
        }
    }

    /**
     * Save credentials to config file
     */
    saveCredentials(credentials: CorosCredentials): void {
        this.ensureConfigDir();

        // Write with restricted permissions (owner read/write only)
        fs.writeFileSync(
            this.configFile,
            JSON.stringify(credentials, null, 2),
            { mode: 0o600 }
        );
    }

    /**
     * Load credentials from config file
     */
    loadCredentials(): CorosCredentials | null {
        if (!fs.existsSync(this.configFile)) {
            return null;
        }

        try {
            const data = fs.readFileSync(this.configFile, 'utf-8');
            return JSON.parse(data) as CorosCredentials;
        } catch (error) {
            console.error('Error loading credentials:', error);
            return null;
        }
    }

    /**
     * Check if credentials exist
     */
    hasCredentials(): boolean {
        return fs.existsSync(this.configFile);
    }

    /**
     * Delete stored credentials
     */
    deleteCredentials(): void {
        if (fs.existsSync(this.configFile)) {
            fs.unlinkSync(this.configFile);
        }
    }

    /**
     * Get config file path
     */
    getConfigPath(): string {
        return this.configFile;
    }
}
