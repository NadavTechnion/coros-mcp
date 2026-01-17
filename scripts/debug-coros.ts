import { CorosClient } from '../src/lib/coros-client';
import { ConfigManager } from '../src/lib/config-manager';

async function main() {
    console.log('🔍 Coros API Debug Script\n');

    // Load credentials from config
    const configManager = new ConfigManager();
    const credentials = configManager.loadCredentials();

    if (!credentials) {
        console.error('❌ No credentials found!');
        console.error('Please run: npm run config');
        console.error('Then configure your Coros credentials in the web interface.');
        console.error(`\nConfig location: ${configManager.getConfigPath()}`);
        process.exit(1);
    }

    console.log(`📡 API URL: ${credentials.apiUrl}`);
    console.log(`📧 Email: ${credentials.email}`);
    console.log(`🔑 Password: ${'*'.repeat(credentials.password.length)}\n`);

    // Create client
    const client = new CorosClient({
        apiUrl: credentials.apiUrl,
        email: credentials.email,
        password: credentials.password,
    });

    try {
        // Test login
        console.log('🔐 Attempting login...');
        await client.login();
        console.log('✅ Login successful!\n');

        // Test query activities
        console.log('📊 Fetching recent activities...');
        const activities = await client.queryActivities({
            pageSize: 5,
        });
        console.log(`✅ Found ${activities.length} activities:\n`);

        activities.forEach((activity, index) => {
            console.log(`${index + 1}. ${activity.name || 'Unnamed Activity'}`);
            console.log(`   Label ID: ${activity.labelId}`);
            console.log(`   Sport Type: ${activity.sportType}`);
            console.log(`   Date: ${new Date(activity.date * 1000).toLocaleString()}\n`);
        });

        // Test download activity detail (if we have activities)
        if (activities.length > 0) {
            const firstActivity = activities[0];
            console.log('📥 Testing activity file download URL...');
            const fileUrl = await client.downloadActivityDetail({
                labelId: firstActivity.labelId,
                sportType: firstActivity.sportType,
                fileType: 'fit',
            });
            console.log(`✅ File URL: ${fileUrl}\n`);
        }

        console.log('🎉 All tests passed!');
    } catch (error) {
        console.error('❌ Error:', error instanceof Error ? error.message : error);
        process.exit(1);
    }
}

main();
