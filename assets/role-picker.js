// Target roles in Job Filters (swipe.html, dashboard.html). Same rules as sign-up: up to 3 roles
// from our own list, one per career field. Saved by set_my_target_roles(), which updates the roles
// the deck reads and the text the scorer reads together.
(function () {
    'use strict';
    const MAX_ROLES = 3;
    let client = null, box = null, chips, input, list, note;
    let allRoles = [], picked = [], savedKey = '', searchNo = 0, timer = null;

    const key = () => picked.map((r) => r.id).join(',');
    const el = (tag, css, text) => {
        const n = document.createElement(tag);
        if (css) n.style.cssText = css;
        if (text) n.textContent = text;
        return n;
    };
    const say = (text, isProblem) => {
        note.textContent = text;
        note.style.color = isProblem ? '#B45309' : '#71717A';
    };
    const defaultNote = () => say(picked.length >= MAX_ROLES
        ? 'You have 3 roles, the most allowed. Remove one to add another.'
        : 'Up to 3 roles, one per career field. If a role is not on your résumé, your match scores may be lower.');

    function draw() {
        chips.replaceChildren();
        picked.forEach((r) => {
            const chip = el('span', 'display:inline-flex; align-items:center; gap:0.4rem; background:rgba(0,255,204,0.14); border:1px solid rgba(0,0,0,0.1); border-radius:20px; padding:0.4rem ' + (picked.length > 1 ? '0.5rem' : '0.85rem') + ' 0.4rem 0.85rem; font-size:0.9rem; font-weight:600; color:#18181b;', r.name);
            if (picked.length > 1) {
                const x = el('button', 'background:none; border:none; cursor:pointer; font-size:1.15rem; line-height:1; color:#52525B; padding:0.15rem 0.35rem;', '×');
                x.type = 'button';
                x.setAttribute('aria-label', 'Remove ' + r.name);
                x.addEventListener('click', () => { picked = picked.filter((p) => p.id !== r.id); draw(); });
                chip.appendChild(x);
            }
            chips.appendChild(chip);
        });
        input.style.display = picked.length >= MAX_ROLES ? 'none' : '';
        input.value = '';
        list.replaceChildren();
        defaultNote();
    }

    function add(role) {
        if (picked.length >= MAX_ROLES) return;
        const same = picked.find((p) => p.family === role.family);
        if (same) {
            say('You already have a role in ' + role.family + ' (' + same.name + '). Remove it first to choose ' + role.name + '.', true);
            return;
        }
        picked.push(role);
        draw();
    }

    function show(roles) {
        list.replaceChildren();
        roles.filter((r) => !picked.some((p) => p.id === r.id)).slice(0, 8).forEach((r) => {
            const b = el('button', 'padding:0.45rem 0.8rem; border-radius:999px; border:1px solid #D4D4D8; background:#fff; color:#18181b; cursor:pointer; font-size:0.85rem;', r.name);
            b.type = 'button';
            b.addEventListener('click', () => add(r));
            list.appendChild(b);
        });
    }

    async function search() {
        const text = input.value.trim();
        const mine = ++searchNo;
        clearTimeout(timer);
        if (text.length < 2) { list.replaceChildren(); defaultNote(); return; }
        const words = text.toLowerCase().split(/\s+/);
        const hits = allRoles.filter((r) => words.every((w) => r.name.toLowerCase().includes(w)));
        show(hits);
        if (hits.length) { say('Tap a role to add it.'); return; }
        // Not a name in our list: ask for the closest roles, as sign-up does.
        say('Looking for the closest role…');
        timer = setTimeout(async () => {
            let close = [];
            try {
                const { data, error } = await client.functions.invoke('suggest-std-roles', { body: { title: text } });
                if (error) throw error;
                close = (data?.suggestions || []).slice().sort((a, b) => Number(a.distance) - Number(b.distance))
                    .map((s) => allRoles.find((r) => r.id === s.role_id)).filter(Boolean);
            } catch (e) { console.error('suggest-std-roles failed', e); }
            if (mine !== searchNo) return;
            show(close);
            say(close.length ? 'Closest roles in our list. Tap one to add it.' : 'No match in our role list. Try another title.', !close.length);
        }, 400);
    }

    async function open(target, supabaseClient, userId) {
        client = supabaseClient;
        box = target;
        box.replaceChildren();
        chips = el('div', 'display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.6rem;');
        input = el('input', 'width:100%; padding:0.8rem 1rem; border:1px solid var(--border); border-radius:8px; font-family:inherit; font-size:16px;');
        input.type = 'text';
        input.id = 'set-role-search';
        input.placeholder = 'Add a role, e.g. Project Manager';
        input.setAttribute('aria-label', 'Add a target role');
        input.autocomplete = 'off';
        input.addEventListener('input', search);
        list = el('div', 'display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:0.5rem;');
        note = el('div', 'font-size:0.8rem; line-height:1.45; margin-top:0.5rem;');
        note.setAttribute('role', 'status');
        box.append(chips, input, list, note);
        picked = []; allRoles = []; savedKey = null;
        input.disabled = true;
        say('Loading your roles…');
        const [mine, all] = await Promise.all([
            client.from('profile_target_roles').select('slot, std_role_id').eq('profile_id', userId).order('slot', { ascending: true }),
            client.from('std_roles').select('id, name, family').eq('active', true).order('name')
        ]);
        if (mine.error || all.error || !(all.data || []).length) {
            // Leave the saved roles alone; the other filters can still be saved.
            say('Could not load your roles. Close this window and open it again to change them.', true);
            return;
        }
        allRoles = all.data;
        picked = (mine.data || []).map((m) => allRoles.find((r) => r.id === m.std_role_id)).filter(Boolean);
        savedKey = key();
        input.disabled = false;
        draw();
    }

    // Returns false when the user must fix something first; throws when saving fails.
    async function save() {
        if (!box || savedKey === null) return true;
        if (input.value.trim()) {
            say('Tap a role from the list to add it, or clear the box.', true);
            input.focus();
            return false;
        }
        if (key() === savedKey) return true;
        const { error } = await client.rpc('set_my_target_roles', { p_role_ids: picked.map((r) => r.id) });
        if (error) throw error;
        savedKey = key();
        return true;
    }

    window.RRRolePicker = { open, save };
})();
