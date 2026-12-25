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
        if (/\/(confirm-email-change|change-email)$/.test(url.pathname)) {
            const body = route.request().postDataJSON();
            sent.push(body);
            const bad = body.code !== undefined && body.code !== '123456';
            return route.fulfill({ json: bad ? { result: { isError: true, message: 'The confirmation code is not valid or has expired.' } } : { result: { result: true } } });
        }
        if (url.pathname.includes('/update-by-id/')) {
            const body = route.request().postDataJSON();
            sent.push(body);
            const needs = body.password !== undefined || body.email !== undefined || body.username !== undefined;
            if (api !== 'today' && needs && body.currentPassword !== 'right-one')
                return route.fulfill({ json: { result: { isError: true, message: 'The current password is not correct.' } } });
            // A pending change comes back with the old address still on the avatar
            const pending = api === 'pending' ? { email: avatar.email } : {};
            return route.fulfill({ json: { result: { result: { ...avatar, ...body, ...pending, password: undefined, currentPassword: undefined } } } });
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
            expect(sent[0]).not.toHaveProperty('username');
            expect(sent[0]).not.toHaveProperty('password');
            expect(sent[0]).not.toHaveProperty('currentPassword');
        });

        for (const [what, selector, value] of [['email', '#avatar-email', 'new@example.com'], ['password', '#avatar-password', 'a-new-password'], ['username', '#avatar-username', 'sam2']]) {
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
                await expect(page.locator('#avatar-edit-success')).toContainText(what === 'username' ? 'successfully' : 'sign in again');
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

async function changeEmail(page, api) {
    const sent = await open(page, api);
    await page.locator('#avatar-email').fill('new@example.com');
    await current(page).fill('right-one');
    await page.locator('#avatar-save-btn').click();
    return sent;
}

test('a saved email change never shows the code step', async ({ page }) => {
    await changeEmail(page, 'new');
    await expect(page.locator('#avatar-edit-success')).toContainText('sign in again');
    await expect(page.locator('[data-email-code]')).toHaveCount(0);
});

test('a pending email change is confirmed with the code, then signs in again', async ({ page }) => {
    const sent = await changeEmail(page, 'pending');
    const step = page.locator('[data-email-code]');
    await expect(step).toContainText('new@example.com');
    await expect(step).toContainText('stays in use until you enter it');
    await step.locator('[data-code]').fill('000000');
    await step.getByRole('button', { name: 'Confirm' }).click();
    await expect(step.getByRole('status')).toContainText('not valid or has expired');
    await step.getByRole('button', { name: 'Send a new code' }).click();
    await step.locator('[data-resend-password]').fill('right-one');
    await step.getByRole('button', { name: 'Send a new code' }).click();
    await expect(step.getByRole('status')).toContainText('on its way');
    expect(sent.at(-1)).toEqual({ currentPassword: 'right-one', newEmail: 'new@example.com' });
    await step.locator('[data-code]').fill('123456');
    await step.getByRole('button', { name: 'Confirm' }).click();
    await expect(step.getByRole('status')).toContainText('Taking you to sign in');
    expect(await page.evaluate(() => localStorage.getItem('oasis_auth'))).toBeNull();

    // The page reloads and offers sign-in, with the reason
    await page.waitForEvent('load');
    await page.setContent('<div id="avatarAuthScreen" hidden><div id="avatarAuthError" style="display: none;"></div></div>');
    await page.evaluate(() => { window.openLoginModal = () => { document.getElementById('avatarAuthScreen').hidden = false; }; });
    await page.addScriptTag({ url: ORIGIN + '/dashboard.js' });
    await expect(page.locator('#avatarAuthError')).toBeVisible();
    await expect(page.locator('#avatarAuthError')).toHaveText('Your email address has been changed. Please sign in again.');
});

test('cancelling a pending email change closes the step', async ({ page }) => {
    await changeEmail(page, 'pending');
    await page.locator('[data-email-code]').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('[data-email-code]')).toHaveCount(0);
});

test('the portal page has the sign-in panel the dashboard opens', () => {
    const html = require('fs').readFileSync(path.join(__dirname, '..', '..', 'portal.html'), 'utf8');
    for (const needed of ['function openLoginModal(', 'id="avatarAuthScreen"', 'id="avatarAuthError"', 'avatar-dashboard.js']) {
        expect(html).toContain(needed);
    }
});

test('a password change warns first, then goes to sign-in with a clear message', async ({ page }) => {
    await open(page, 'today');
    await page.locator('#avatar-password').fill('a-new-password');
    await expect(page.locator('#avatar-password-note')).toHaveText('After changing your password you will need to sign in again.');
    await current(page).fill('right-one');
    await page.locator('#avatar-save-btn').click();
    await expect(page.locator('#avatar-edit-success')).toHaveText('Password changed. Please sign in again.');
    expect(await page.evaluate(() => localStorage.getItem('oasis_auth'))).toBeNull();

    await page.waitForEvent('load');
    await page.setContent('<div id="avatarAuthScreen" hidden><div id="avatarAuthError" style="display: none;"></div></div>');
    await page.evaluate(() => { window.openLoginModal = () => { document.getElementById('avatarAuthScreen').hidden = false; }; });
    await page.addScriptTag({ url: ORIGIN + '/dashboard.js' });
    await expect(page.locator('#avatarAuthError')).toHaveText('Password changed. Please sign in again.');
    await expect(page.locator('#avatarAuthScreen')).toBeVisible();
    await expect(page.locator('#avatar-edit-error')).toHaveCount(0);
});

test('password and email cannot be changed in one save', async ({ page }) => {
    const sent = await open(page, 'today');
    await page.locator('#avatar-password').fill('a-new-password');
    await page.locator('#avatar-email').fill('new@example.com');
    await current(page).fill('right-one');
    await page.locator('#avatar-save-btn').click();
    await expect(page.locator('#avatar-edit-error')).toContainText('one at a time');
    expect(sent).toHaveLength(0);
});
