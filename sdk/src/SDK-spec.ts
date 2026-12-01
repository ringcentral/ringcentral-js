import {expect, SDK, spy} from './test/test';

describe('RingCentral.SDK', () => {
    it('defaults to production when no server is supplied', () => {
        const path = '/restapi/oauth/token';
        const expected = 'https://platform.ringcentral.com' + path;

        expect(new SDK().createUrl(path, {addServer: true})).toBe(expected);
        expect(new SDK({server: undefined}).createUrl(path, {addServer: true})).toBe(expected);
    });

    it('uses an explicitly configured server', () => {
        const sdk = new SDK({server: 'https://example.test'});

        expect(sdk.createUrl('/restapi/oauth/token', {addServer: true})).toBe('https://example.test/restapi/oauth/token');
    });

    it('connects to production', async function theTest() {
        const server = SDK.server.production;
        const sdk = new SDK({
            server,
            clientId: '',
            clientSecret: '',
        });

        // production's /restapi/v1.0/status triggers service overloaded very easily, but /restapi/v1.0 works fine
        const res = await sdk.platform().get('/restapi/v1.0', null, {skipAuthCheck: true});

        await sdk.cache().clean();

        expect(res.status).toEqual(200);
    });

    it('sets rate limit', async function rateLimitTest() {
        const sdk = new SDK({handleRateLimit: 60});
        expect(sdk.platform()['_handleRateLimit']).toEqual(60);
    });

    describe('handleLoginRedirect', () => {
        const sdk = new SDK();

        it('handles hash', () => {
            const s = spy();

            const win = {
                location: {hash: '#foo', origin: 'foo'},
                opener: {postMessage: s},
            };

            SDK.handleLoginRedirect(null, win);

            expect(s.mock.calls[0][0]).toEqual({RCAuthorizationResponse: '#foo'});
            expect(s.mock.calls[0][1]).toEqual('foo');
        });

        it('handles query', () => {
            const s = spy();

            const win = {
                location: {search: '?foo'},
                opener: {postMessage: s},
            };

            SDK.handleLoginRedirect('foo', win);

            expect(s.mock.calls[0][0]).toEqual({RCAuthorizationResponse: '?foo'});
            expect(s.mock.calls[0][1]).toEqual('foo');
        });
    });
});
