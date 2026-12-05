(() => {
    const nav = document.querySelector('header nav');
    const area = document.createElement('div');
    area.className = 'auth-nav';
    nav.append(area);
    const dialog = document.createElement('dialog');
    dialog.className = 'auth-dialog';
    dialog.innerHTML = `<form class="auth-form"><button type="button" class="auth-close" aria-label="Close">×</button><h2 id="auth-title">Sign In</h2><p class="muted" id="auth-subtitle"></p><label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="32" pattern="[a-zA-Z0-9_.\\-]+"></label><label>Password<input name="password" type="password" required minlength="8" maxlength="128"></label><label class="auth-remember"><input name="remember" type="checkbox"> Remember me</label><p class="auth-error" role="alert"></p><button class="hex gold" type="submit" id="auth-submit">Sign In</button><p class="auth-switch"><span></span> <button type="button" class="auth-text"></button></p></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form'), error = dialog.querySelector('.auth-error'), submit = dialog.querySelector('#auth-submit');
    let mode = 'login';
    async function request(route, body) {
        const response = await fetch('/api/' + route, body === undefined ? {} : {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Request failed.');
        return result;
    }
    function showMode(next) {
        mode = next;
        const register = mode === 'register';
        dialog.querySelector('#auth-title').textContent = register ? 'Create Account' : 'Welcome Back';
        dialog.querySelector('#auth-subtitle').textContent = register ? 'Join QuizArena and save your progress.' : 'Sign in to save and review your results.';
        submit.textContent = register ? 'Register' : 'Sign In';
        form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
        dialog.querySelector('.auth-switch span').textContent = register ? 'Already have an account?' : "Don't have an account?";
        dialog.querySelector('.auth-text').textContent = register ? 'Sign In' : 'Register';
        error.textContent = '';
    }
    function open(next) { form.reset(); showMode(next); dialog.showModal(); }
    function paint(user) {
        area.replaceChildren();
        const button = document.createElement('button'); button.className = 'auth-button';
        if (user) {
            const name = document.createElement('span'); name.className = 'auth-name'; name.textContent = 'Hi, ' + user.email;
            area.append(name); button.textContent = 'Sign Out';
            button.onclick = async () => { if (!confirm('Sign out? Any unfinished quiz will be lost.')) return; button.disabled = true; try { await request('logout', {}); location.href = 'index.html'; } catch(e) { alert(e.message); button.disabled = false; } };
        } else { button.textContent = 'Sign In'; button.onclick = () => open('login'); }
        area.append(button);
    }
    dialog.querySelector('.auth-close').onclick = () => dialog.close();
    dialog.querySelector('.auth-text').onclick = () => showMode(mode === 'login' ? 'register' : 'login');
    form.onsubmit = async event => {
        event.preventDefault();
        if (document.querySelector('[data-page="exam"], [data-page="practice"]') && !confirm('Signing in will restart your current quiz. Continue?')) return;
        submit.disabled = true; error.textContent = '';
        try { await request(mode, {username:form.elements.username.value.trim(),password:form.elements.password.value,remember:form.elements.remember.checked}); dialog.close(); location.reload(); }
        catch(e) { error.textContent = e.message; }
        finally { submit.disabled = false; }
    };
    window.qaAuthReady = request('me').then(({user}) => paint(user)).catch(() => { paint(null); });
})();
