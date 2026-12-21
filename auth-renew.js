// Keeps people signed in whatever their device clock says.
//
// supabase-js decides when to renew the one-hour access token by reading the DEVICE clock. On a
// device whose clock runs slow it keeps sending a token the server already considers expired, and
// the request just fails (found 2026-12-03: swipe-to-apply bounced back with no message).
// So the server's answer decides here, not the clock: if it rejects the token, renew once with the
// long-lived refresh token and send the same request again.
//
// Docs: https://supabase.com/docs/guides/auth/sessions (clock skew; sessions last indefinitely)
//       https://supabase.com/docs/guides/api/automatic-retries-in-supabase-js (custom global.fetch)
//       https://supabase.com/docs/reference/javascript/auth-refreshsession
(function () {
    'use strict';

    let client = null;
    let anonKey = '';
    let renewing = null;
    const nativeFetch = (input, init) => window.fetch(input, init);

    async function currentToken() {
        const { data } = await client.auth.getSession();
        return data?.session?.access_token || null;
    }

    // One renewal at a time, shared by every request that was rejected together.
    // Resolves to { token } worth retrying with, or { error } saying why there is none.
    function renew(rejectedToken) {
        if (renewing) return renewing;
        renewing = (async () => {
            const now = await currentToken();
            if (now && rejectedToken && now !== rejectedToken) return { token: now }; // already renewed meanwhile
            const { data, error } = await client.auth.refreshSession();
            return { token: error ? null : (data?.session?.access_token || null), error };
        })().catch(error => ({ token: null, error })).finally(() => { renewing = null; });
        return renewing;
    }

    async function isTokenRejection(response, url) {
        if (response.status === 401) return true;
        // Storage reports an expired token as 400/403 with the claim named in the body.
        if ((response.status === 400 || response.status === 403) && url.includes('/storage/v1/')) {
            const text = await response.clone().text().catch(() => '');
            return /jwt expired|"exp" claim|token is expired/i.test(text);
        }
        return false;
    }

    // Drop-in fetch for requests that carry the signed-in user's token. A rejected request was
    // never carried out, so sending it again is safe.
    async function rrFetch(input, init) {
        const response = await nativeFetch(input, init);
        if (!client || !init || !init.headers) return response;
        const url = String(input && input.url ? input.url : input);
        // Auth calls are left alone: supabase-js holds its own lock during some of them.
        if (url.includes('/auth/v1/')) return response;
        const headers = new Headers(init.headers);
        const sent = (headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        if (!sent || sent === anonKey) return response;
        if (!(await isTokenRejection(response, url))) return response;
        const { token: fresh } = await renew(sent);
        if (!fresh) return response;
        headers.set('Authorization', 'Bearer ' + fresh);
        return nativeFetch(input, Object.assign({}, init, { headers }));
    }

    function attach(supabaseClient, supabaseAnonKey) {
        client = supabaseClient;
        anonKey = supabaseAnonKey;
        const originalGetUser = client.auth.getUser.bind(client.auth);
        client.auth.getUser = async function (jwt) {
            if (jwt) return originalGetUser(jwt);
            const used = await currentToken().catch(() => null);
            const first = await originalGetUser();
            const status = first.error && first.error.status;
            if (status !== 401 && status !== 403) return first;
            const renewed = await renew(used);
            if (renewed.token) return originalGetUser();
            // Say why renewal failed: "could not reach the server" is not a sign-out.
            return renewed.error ? { data: { user: null }, error: renewed.error } : first;
        };
    }

    // For actions the user is waiting on: say what went wrong instead of silently doing nothing.
    // A network or server fault is not a sign-out, so only a real refusal sends them to log in.
    function explainNoUser(error) {
        const status = error && error.status;
        const refused = !error || error.name === 'AuthSessionMissingError' || (status >= 400 && status < 500 && status !== 429);
        if (refused) {
            alert('Your sign-in has ended. Please sign in again to continue.');
            window.location.href = 'login.html';
        } else {
            alert('We could not reach the server. Please check your connection and try again.');
        }
    }

    window.rrAuth = { fetch: rrFetch, attach, explainNoUser };
})();
