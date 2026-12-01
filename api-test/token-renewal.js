async function testTokenRenewal(platform, accountPath, accountId, {flow, requiresRefreshToken = true}) {
    if (!process.argv.includes('--test-renewal')) {
        return;
    }
    if (requiresRefreshToken && !(await platform.auth().refreshTokenValid())) {
        throw new Error(`The ${flow} login must return a valid refresh token to test renewal.`);
    }

    let renewals = 0;
    platform.on(platform.events.refreshSuccess, () => { renewals++; });

    await platform.auth().setData({expire_time: Date.now() - 1000});
    const response = await platform.get(accountPath);
    const account = await response.json();
    if (renewals !== 1 || account?.id !== accountId) {
        throw new Error('Expected one token renewal and the same account after simulating expiry.');
    }
    console.log(`HTTP ${response.status}. Automatic ${flow} renewal succeeded.`);
}

module.exports = {testTokenRenewal};
