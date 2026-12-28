const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const ORIGIN = 'https://portal.test';

// Runs the real server function with a stand-in store and API
function server(api, calls) {
    const source = fs.readFileSync(path.join(root, 'api', 'activate-avatar.js'), 'utf8').replace('export default', 'module.exports =');
    const record = { email: 'sam@example.com', username: 'sam', tempPassword: 'temp-pass-1', avatarId: 'a1' };
    const module = { exports: {} };
    vm.runInNewContext(source, {
        module, console, encodeURIComponent,
        process: { env: { OASIS_API_URL_LIVE: 'https://api.test' } },
        require: () => ({ createClient: () => ({ on() {}, connect: async () => {}, get: async () => JSON.stringify(record), del: async () => {} }) }),
        fetch: async (url, options) => {
            const body = options.body ? JSON.parse(options.body) : null;
            let reply = { result: { result: { jwtToken: 't' } } };
            if (url.includes('update-by-email')) {
                calls.push(body);
                reply = api === 'new' && body.currentPassword !== record.tempPassword
                    ? { result: { isError: true, message: 'The current password is not correct.' } }
                    : api === 'refusing' ? { result: { isError: true, message: 'That password cannot be used.' } } : { result: {} };
            }
            return { ok: true, status: 200, text: async () => JSON.stringify(reply) };
        }
    });
    return module.exports;
}

async function open(page, api, calls, seen) {
    const handler = server(api, calls);
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/activate') return route.fulfill({ path: path.join(root, 'activate.html'), contentType: 'text/html' });
        if (url.pathname !== '/api/activate-avatar') return route.fulfill({ status: 404, body: '' });
        let status = 200, json;
        const res = { setHeader() {}, status(code) { status = code; return this; }, json(value) { json = value; }, end() {} };
        await handler({ method: 'POST', body: route.request().postDataJSON() }, res);
        seen.push(route.request().postData(), JSON.stringify(json));
        return route.fulfill({ status, json });
    });
    await page.goto(ORIGIN + '/activate?key=k1&email=sam%40example.com');
    await page.locator('#newPassword').fill('a-new-password');
    await page.locator('#confirmPassword').fill('a-new-password');
    await page.locator('#submitBtn').click();
}

for (const api of ['today', 'new']) {
    test(`activation works with the ${api} API and the temporary password stays on the server`, async ({ page }) => {
        const calls = [], seen = [];
        await open(page, api, calls, seen);
        await expect(page.locator('#status')).toContainText('activated');
        expect(calls[0].currentPassword).toBe('temp-pass-1');
        expect(seen.join(' ') + page.url() + await page.content()).not.toContain('temp-pass-1');
        expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain('temp-pass-1');
    });
}

test('a refusal shows the API message and allows a retry', async ({ page }) => {
    await open(page, 'refusing', [], []);
    await expect(page.locator('#status')).toContainText('That password cannot be used.');
    await expect(page.locator('#submitBtn')).toBeEnabled();
});
