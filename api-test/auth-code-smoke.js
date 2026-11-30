const {randomBytes} = require('node:crypto');
const {createServer} = require('node:http');
const {SDK} = require('@ringcentral/sdk');
const {testTokenRenewal} = require('./token-renewal');

async function getAuthorizationCode(platform, redirectUri) {
    const callback = new URL(redirectUri);
    if (
        callback.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(callback.hostname) ||
        !callback.port || callback.search || callback.hash
    ) {
        throw new Error('Use a registered HTTP localhost redirect URI with an explicit port, such as http://localhost:5000/oauth2callback.');
    }

    const state = randomBytes(16).toString('hex');
    const loginUrl = platform.loginUrl({state, usePKCE: true});
    const server = createServer();
    try {
        return await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.on('request', (request, response) => {
                const url = new URL(request.url, redirectUri);
                if (request.method !== 'GET' || url.pathname !== callback.pathname) {
                    response.writeHead(404).end();
                    return;
                }
                if (url.searchParams.get('state') !== state) {
                    response.writeHead(400).end('OAuth state did not match. Use the login URL printed in the terminal.');
                    return;
                }

                try {
                    const {code} = platform.parseLoginRedirect(url.search);
                    if (!code) {
                        throw new Error('The authorization callback did not contain a code.');
                    }
                    response.end('Authorization received. Return to the terminal for the smoke test result.');
                    resolve(code);
                } catch (error) {
                    response.writeHead(400).end('Authorization failed. Check the terminal for details.');
                    reject(error);
                }
            });
            server.listen(Number(callback.port), callback.hostname, () => {
                console.log('Open this URL in your browser and authorize the app.');
                console.log(loginUrl);
            });
        });
    } finally {
        server.close();
    }
}

async function main() {
    const {
        RC_SERVER_URL: server,
        RC_CLIENT_ID: clientId,
        RC_CLIENT_SECRET: clientSecret,
        RC_REDIRECT_URI: redirectUri = 'http://localhost:5000/oauth2callback',
    } = process.env;
    if (!server || !clientId || !clientSecret) {
        throw new Error('Set RC_SERVER_URL, RC_CLIENT_ID, and RC_CLIENT_SECRET for your authorization-code app.');
    }

    const platform = new SDK({server, clientId, clientSecret, redirectUri}).platform();
    const code = await getAuthorizationCode(platform, redirectUri);
    await platform.login({code});
    console.log('Authorization-code login succeeded.');

    const accountPath = '/restapi/v2/accounts/~';
    const response = await platform.get(accountPath);
    const account = await response.json();
    if (!account?.id) {
        throw new Error('The account response did not contain an account ID.');
    }
    console.log({account});
    console.log(`HTTP ${response.status}. Received account details.`);

    await testTokenRenewal(platform, accountPath, account.id, {flow: 'authorization-code'});
}

main().catch(error => {
    const status = error.response ? ` (HTTP ${error.response.status})` : '';
    console.error(`Smoke test failed${status}. ${error.message}`);
    process.exitCode = 1;
});
