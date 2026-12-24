const { test, expect } = require('@playwright/test');
const path = require('path');

const script = path.join(__dirname, '..', '..', 'avatar-dashboard.js');
const ORIGIN = 'https://portal.test';
const avatar = { id: 'a1', username: 'sam', email: 'sam@example.com', firstName: 'Sam', lastName: 'Lee' };

// api 'today' ignores currentPassword; 'new' refuses a change of email or password without the right one
async function open(page, api) {
    const sent = [];
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<div id="avatar-dashboard-content"></div>' });
        if (url.pathname === '/dashboard.js') return route.fulfill({ path: script, contentType: 'text/javascript' });
        if (url.pathname.includes('/update-by-id/')) {
            const body = route.request().postDataJSON();
            sent.push(body);
            const needs = body.password !== undefined || body.email !== undefined;
            if (api === 'new' && needs && body.currentPassword !== 'right-one')
                return route.fulfill({ json: { result: { isError: true, message: 'The current password is not correct.' } } });
            return route.fulfill({ json: { result: { result: { ...avatar, ...body, password: undefined, currentPassword: undefined } } } });
        }
        if (url.pathname.includes('avatar')) return route.fulfill({ json: { result: { result: avatar } } });
        return route.fulfill({ status: 404, body: '' });
    });
    await page.goto(ORIGIN + '/');
    await page.evaluate(() => localStorage.setItem('oasis_auth', JSON.stringify({ avatarId: 'a1', token: 't', jwtToken: 't', avatar: { id: 'a1', jwtToken: 't' } })));
    await page.addScriptTag({ url: ORIGIN + '/dashboard.js' });
    await page.evaluate(() => loadAvatarDashboard());
    await page.evaluate(() => avatarDashboardEditProfile());
    return sent;
}

const current = page => page.getByLabel('Current password');

for (const api of ['today', 'new']) {
    test.describe(`with the ${api} API`, () => {
        test('a name change sends no email or password', async ({ page }) => {
            const sent = await open(page, api);
            await page.locator('#avatar-firstname').fill('Other');
            await expect(current(page)).toBeHidden();
            await page.locator('#avatar-save-btn').click();
            await expect(page.locator('#avatar-edit-success')).toBeVisible();
            expect(sent[0]).not.toHaveProperty('email');
            expect(sent[0]).not.toHaveProperty('password');
            expect(sent[0]).not.toHaveProperty('currentPassword');
        });

        for (const [what, selector, value] of [['email', '#avatar-email', 'new@example.com'], ['password', '#avatar-password', 'a-new-password']]) {
            test(`changing the ${what} asks for the current password and sends it`, async ({ page }) => {
                const sent = await open(page, api);
                await page.locator(selector).fill(value);
                await expect(current(page)).toBeVisible();
                await expect(current(page)).toHaveAttribute('autocomplete', 'current-password');
                await page.locator('#avatar-save-btn').click();
                expect(sent).toHaveLength(0);
                await current(page).fill('right-one');
                await page.locator('#avatar-save-btn').click();
                await expect(page.locator('#avatar-edit-success')).toBeVisible();
                await expect(page.locator('#avatar-edit-success')).toContainText(what === 'email' ? 'sign in again' : 'successfully');
                expect(sent[0][what]).toBe(value);
                if (what === 'password') expect(sent[0].confirmPassword).toBe(value);
                expect(sent[0].currentPassword).toBe('right-one');
                await expect(current(page)).toHaveValue('');
            });
        }
    });
}

test('a refusal shows the API message, clears the box and allows a retry', async ({ page }) => {
    await open(page, 'new');
    await page.locator('#avatar-password').fill('a-new-password');
    await current(page).fill('wrong-one');
    await page.locator('#avatar-save-btn').click();
    await expect(page.locator('#avatar-edit-error')).toHaveText('The current password is not correct.');
    await expect(current(page)).toHaveValue('');
    await expect(page.locator('#avatar-save-btn')).toBeEnabled();
});
