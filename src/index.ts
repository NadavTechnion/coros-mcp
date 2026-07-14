#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
    Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { CorosClient } from './lib/coros-client.js';
import { ConfigManager } from './lib/config-manager.js';

// Initialize config manager
const configManager = new ConfigManager();

// Lazy-load Coros client
let corosClient: CorosClient | null = null;

function getCorosClient(): CorosClient {
    if (!corosClient) {
        const credentials = configManager.loadCredentials();
        if (!credentials) {
            throw new Error('Not authenticated. Please use the login tool first.');
        }
        corosClient = new CorosClient({
            apiUrl: credentials.apiUrl,
            email: credentials.email,
            password: credentials.password,
        });
    }
    return corosClient;
}

// Create MCP server
const server = new Server(
    {
        name: 'coros-mcp-server',
        version: '1.0.0',
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Define tools
const tools: Tool[] = [
    {
        name: 'login',
        description:
            'Start the authentication process by opening a web browser. The user will complete login in the browser and then confirm when done.',
        inputSchema: {
            type: 'object',
            properties: {},
        },
    },
    {
        name: 'get_recent_activities',
        description:
            'Get recent Coros activities. Returns a list of workouts with basic information like date, name, and sport type.',
        inputSchema: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Maximum number of activities to return (default: 20)',
                    default: 20,
                },
                sportTypes: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Filter by sport types (optional)',
                },
                fromDate: {
                    type: 'string',
                    description: 'Start date in ISO format (optional)',
                },
                toDate: {
                    type: 'string',
                    description: 'End date in ISO format (optional)',
                },
            },
        },
    },
    {
        name: 'get_activity_file_url',
        description:
            'Get the download URL for a specific activity file (FIT, TCX, or GPX format)',
        inputSchema: {
            type: 'object',
            properties: {
                labelId: {
                    type: 'string',
                    description: 'The activity label ID',
                },
                sportType: {
                    type: 'number',
                    description: 'The sport type number',
                },
                fileType: {
                    type: 'string',
                    description: 'File type: fit, tcx, or gpx',
                    enum: ['fit', 'tcx', 'gpx'],
                },
            },
            required: ['labelId', 'sportType', 'fileType'],
        },
    },
    {
        name: 'get_profile',
        description:
            'Get user profile including personal metrics and training zones (heart rate zones, pace zones)',
        inputSchema: {
            type: 'object',
            properties: {},
        },
    },
    {
        name: 'get_evolab_metrics',
        description:
            'Get EvoLab metrics including running fitness scores, training status, recovery data, and efficiency trends',
        inputSchema: {
            type: 'object',
            properties: {},
        },
    },
    {
        name: 'get_sleep_data',
        description:
            'Get nightly sleep data (total/deep/light/REM/awake minutes and sleep heart rate) for a date range. Uses the COROS mobile API.',
        inputSchema: {
            type: 'object',
            properties: {
                fromDate: {
                    type: 'string',
                    description: 'Start date in ISO format (optional, default: 30 days ago)',
                },
                toDate: {
                    type: 'string',
                    description: 'End date in ISO format (optional, default: today)',
                },
            },
        },
    },
    {
        name: 'get_training_calendar',
        description:
            'Get training schedule and calendar for a date range',
        inputSchema: {
            type: 'object',
            properties: {
                startDate: {
                    type: 'string',
                    description: 'Start date in YYYYMMDD format',
                },
                endDate: {
                    type: 'string',
                    description: 'End date in YYYYMMDD format',
                },
            },
            required: ['startDate', 'endDate'],
        },
    },
    {
        name: 'get_sport_types',
        description:
            'Get a mapping of all supported sport types and their IDs',
        inputSchema: {
            type: 'object',
            properties: {},
        },
    },
    {
        name: 'get_activity_details',
        description:
            'Get comprehensive activity data including summary metrics, laps, time-series data, zones, and weather',
        inputSchema: {
            type: 'object',
            properties: {
                labelId: {
                    type: 'string',
                    description: 'The activity label ID',
                },
                sportType: {
                    type: 'number',
                    description: 'The sport type number',
                },
            },
            required: ['labelId', 'sportType'],
        },
    },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        // Skip authentication check for login tool
        if (name !== 'login') {
            await getCorosClient().login();
        }

        switch (name) {
            case 'login': {
                // Import dynamically
                const { startAuthServer } = await import('./lib/auth-server.js');
                const open = (await import('open')).default;

                const result = await startAuthServer();

                if (!result.success || !result.url) {
                    throw new Error(result.message);
                }

                // Open browser automatically
                try {
                    await open(result.url);
                } catch (err) {
                    console.error('Could not open browser automatically');
                }

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                success: true,
                                message: `🌐 Login page opened in your browser at ${result.url}\n\n` +
                                    `📝 Please complete the login in your browser, then tell me "I'm logged in" to continue.\n\n` +
                                    `💡 If the browser didn't open automatically, please visit: ${result.url}`,
                                url: result.url
                            }, null, 2),
                        },
                    ],
                };
            }

            case 'get_recent_activities': {
                const client = getCorosClient();
                await client.login();

                const limit = (args?.limit as number) ?? 20;
                const sportTypes = (args?.sportTypes as string[]) ?? [];
                const fromDate = args?.fromDate
                    ? new Date(args.fromDate as string)
                    : undefined;
                const toDate = args?.toDate
                    ? new Date(args.toDate as string)
                    : undefined;

                const activities = await client.queryActivities({
                    pageSize: limit,
                    sportTypes,
                    from: fromDate,
                    to: toDate,
                });

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(activities, null, 2),
                        },
                    ],
                };
            }

            case 'get_activity_file_url': {
                const labelId = args?.labelId as string;
                const sportType = args?.sportType as number;
                const fileType = args?.fileType as string;

                if (!labelId || !sportType || !fileType) {
                    throw new Error(
                        'Missing required parameters: labelId, sportType, fileType'
                    );
                }

                const fileUrl = await getCorosClient().downloadActivityDetail({
                    labelId,
                    sportType,
                    fileType,
                });

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({ fileUrl }, null, 2),
                        },
                    ],
                };
            }

            case 'get_profile': {
                const profile = await getCorosClient().getPrivateProfile();

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(profile, null, 2),
                        },
                    ],
                };
            }

            case 'get_sleep_data': {
                const { fromDate, toDate } = (args || {}) as {
                    fromDate?: string;
                    toDate?: string;
                };
                const to = toDate ? new Date(toDate) : new Date();
                const from = fromDate
                    ? new Date(fromDate)
                    : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
                const sleep = await getCorosClient().getSleepData({ from, to });

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(sleep, null, 2),
                        },
                    ],
                };
            }

            case 'get_evolab_metrics': {
                const metrics = await getCorosClient().getAnalyseData();

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(metrics, null, 2),
                        },
                    ],
                };
            }

            case 'get_training_calendar': {
                const startDate = args?.startDate as string;
                const endDate = args?.endDate as string;

                if (!startDate || !endDate) {
                    throw new Error('Missing required parameters: startDate, endDate');
                }

                const schedule = await getCorosClient().getTrainingSchedule({
                    startDate,
                    endDate,
                });

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(schedule, null, 2),
                        },
                    ],
                };
            }

            case 'get_sport_types': {
                const sportTypes = await getCorosClient().getSportTypeList();

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(sportTypes, null, 2),
                        },
                    ],
                };
            }

            case 'get_activity_details': {
                const labelId = args?.labelId as string;
                const sportType = args?.sportType as number;

                if (!labelId || !sportType) {
                    throw new Error('Missing required parameters: labelId, sportType');
                }

                const details = await getCorosClient().getActivityDetail({
                    labelId,
                    sportType,
                });

                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(details, null, 2),
                        },
                    ],
                };
            }

            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    } catch (error) {
        const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
        return {
            content: [
                {
                    type: 'text',
                    text: `Error: ${errorMessage}`,
                },
            ],
            isError: true,
        };
    }
});

// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Coros MCP Server running on stdio');
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
