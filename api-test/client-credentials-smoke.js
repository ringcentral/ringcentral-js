const {SDK} = require('@ringcentral/sdk');
const {testTokenRenewal} = require('./token-renewal');

async function main() {
    const {RC_SERVER_URL: server, RC_CLIENT_ID: clientId, RC_CLIENT_SECRET: clientSecret} = process.env;
    if (!server || !clientId || !clientSecret) {
        throw new Error('Set RC_SERVER_URL, RC_CLIENT_ID, and RC_CLIENT_SECRET in .env or export them in your shell.');
    }

    const platform = new SDK({server, clientId, clientSecret}).platform();
    await platform.login();
    console.log('Client credentials login succeeded.');

    const accountPath = '/restapi/v2/accounts/~';
    const response = await platform.get(accountPath);
    const account = await response.json();
    console.log({account});
    if (!account?.id) {
        throw new Error('The account response did not contain an account ID.');
    }
    console.log(`HTTP ${response.status}. Received account details.`);

    await testTokenRenewal(platform, accountPath, account.id, {flow: 'client-credentials', requiresRefreshToken: false});
}

main().catch(error => {
    const status = error.response ? ` (HTTP ${error.response.status})` : '';
    console.error(`Smoke test failed${status}. ${error.message}`);
    process.exitCode = 1;
});
