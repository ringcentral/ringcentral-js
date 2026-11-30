const {SDK} = require('@ringcentral/sdk');
const {testTokenRenewal} = require('./token-renewal');

async function main() {
    const {RC_SERVER_URL: server, RC_CLIENT_ID: clientId, RC_CLIENT_SECRET: clientSecret, RC_JWT: jwt} = process.env;
    if (!server || !clientId || !clientSecret || !jwt) {
        throw new Error('Set RC_SERVER_URL, RC_CLIENT_ID, RC_CLIENT_SECRET, and RC_JWT for your JWT-enabled app.');
    }

    const platform = new SDK({server, clientId, clientSecret}).platform();
    await platform.login({jwt});
    console.log('JWT login succeeded.');

    const accountPath = '/restapi/v2/accounts/~';
    const response = await platform.get(accountPath);
    const account = await response.json();
    if (!account?.id) {
        throw new Error('The account response did not contain an account ID.');
    }
    console.log({account});
    console.log(`HTTP ${response.status}. Received account details.`);

    await testTokenRenewal(platform, accountPath, account.id, {flow: 'JWT'});
}

main().catch(error => {
    const status = error.response ? ` (HTTP ${error.response.status})` : '';
    console.error(`Smoke test failed${status}. ${error.message}`);
    process.exitCode = 1;
});
