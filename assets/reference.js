// Search and filtering for reference.html. Needs reference-data.js and highlight.js.
(() => {
    const data = window.X86_REFERENCE;
    const form = document.getElementById('filters');
    const search = document.getElementById('search');
    const convention = document.getElementById('convention');
    const type = document.getElementById('type');
    const results = document.getElementById('results');
    const count = document.getElementById('count');
    const empty = document.getElementById('empty');

    const savedLabels = {
        caller: 'caller-saved',
        callee: 'callee-saved',
        none: 'not saved by either side',
    };

    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function registerCard(register) {
        const card = el('article', '', 'entry');
        const title = el('h2', register.name);
        const list = el('dl');
        const rows = {};

        for (const [key, info] of Object.entries(register.roles)) {
            const row = el('div');
            const value = el('dd', info.use);
            if (info.saved) value.append(' ', el('span', savedLabels[info.saved], `badge ${info.saved}`));
            row.append(el('dt', data.conventions[key]), value);
            rows[key] = row;
            list.append(row);
        }

        card.append(
            el('p', 'Register', 'kind'),
            title,
            el('p', `Also: ${register.aliases.join(', ')}`, 'aliases'),
            el('p', register.summary),
            list,
        );
        return { kind: 'register', entry: register, card, title, rows };
    }

    function instructionCard(instruction) {
        const card = el('article', '', 'entry');
        const syntax = el('p', 'Syntax: ');
        syntax.append(el('code', instruction.syntax));

        const figure = el('figure', '', 'code');
        const pre = el('pre');
        const code = el('code', instruction.example);
        pre.tabIndex = 0;
        pre.append(code);
        figure.append(el('figcaption', `${instruction.name} example (${instruction.bits}-bit)`), pre);
        window.highlightAsm(code);

        card.append(
            el('p', `Instruction: ${data.groups[instruction.group]}`, 'kind'),
            el('h2', instruction.name),
            el('p', instruction.summary),
            syntax,
            el('p', `Flags changed: ${instruction.flags}`),
            figure,
        );

        if (instruction.lesson) {
            const link = el('a', `See ${instruction.name} in the lesson`);
            link.href = `index.html#${instruction.lesson}`;
            const paragraph = el('p');
            paragraph.append(link);
            card.append(paragraph);
        }
        return { kind: 'instruction', entry: instruction, card };
    }

    const items = [
        ...data.registers.map(registerCard),
        ...data.instructions.map(instructionCard),
    ];

    function matchesFilters(item, chosenConvention, chosenType) {
        const { kind, entry } = item;

        if (kind === 'instruction') {
            if (chosenConvention === 'x86' && entry.name === 'SYSCALL') return false;
            return chosenType === '' || chosenType === 'instructions' || chosenType === entry.group;
        }

        const roles = chosenConvention
            ? [entry.roles[chosenConvention]]
            : Object.values(entry.roles);

        // A null "saved" value means the register does not exist in that mode.
        if (roles.every((info) => info.saved === null)) return false;

        if (chosenType === '' || chosenType === 'registers') return true;
        if (chosenType === 'caller' || chosenType === 'callee') {
            return roles.some((info) => info.saved === chosenType);
        }
        return roles.some((info) => info.tags.includes(chosenType));
    }

    // 3: exact name, 2: start of a name, 1: start of a word in the text, 0: no match.
    function score(item, terms, chosenConvention) {
        const { entry } = item;
        const names = [entry.name, entry.name32, ...entry.aliases]
            .filter(Boolean)
            .map((name) => name.toLowerCase());
        const roles = entry.roles
            ? (chosenConvention ? [entry.roles[chosenConvention]] : Object.values(entry.roles))
            : [];
        const text = [entry.summary, entry.syntax, data.groups[entry.group], ...roles.map((info) => info.use)]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

        let total = 0;
        for (const term of terms) {
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (names.includes(term)) total += 3;
            else if (names.some((name) => name.startsWith(term))) total += 2;
            else if (new RegExp(`(^|\\W)${escaped}`).test(text)) total += 1;
            else return 0;
        }
        return total;
    }

    function saveState() {
        const params = new URLSearchParams();
        if (search.value) params.set('q', search.value);
        if (convention.value) params.set('convention', convention.value);
        if (type.value) params.set('type', type.value);
        const query = params.toString();
        history.replaceState(null, '', query ? `?${query}` : location.pathname);
    }

    function update() {
        const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
        const chosen = convention.value;

        const shown = items
            .map((item, order) => ({
                item,
                order,
                rank: terms.length ? score(item, terms, chosen) : 1,
            }))
            .filter(({ item, rank }) => rank > 0 && matchesFilters(item, chosen, type.value))
            .sort((a, b) => b.rank - a.rank || a.order - b.order)
            .map(({ item }) => item);

        for (const item of items) {
            if (item.kind !== 'register') continue;
            item.title.textContent = chosen === 'x86' && item.entry.name32
                ? item.entry.name32
                : item.entry.name;
            for (const [key, row] of Object.entries(item.rows)) {
                row.hidden = chosen !== '' && key !== chosen;
            }
        }

        results.replaceChildren(...shown.map((item) => item.card));
        count.textContent = `${shown.length} of ${items.length} entries shown`;
        empty.hidden = shown.length > 0;
    }

    function changed() {
        update();
        saveState();
    }

    // Restore a shared link such as reference.html?q=rsp&convention=win64
    const initial = new URLSearchParams(location.search);
    search.value = initial.get('q') ?? '';
    for (const [select, name] of [[convention, 'convention'], [type, 'type']]) {
        const wanted = initial.get(name);
        if ([...select.options].some((option) => option.value === wanted)) select.value = wanted;
    }

    form.hidden = false;
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    form.addEventListener('submit', (event) => event.preventDefault());
    // The reset event fires before the fields are cleared.
    form.addEventListener('reset', () => setTimeout(changed));
    document.getElementById('clear').addEventListener('click', () => {
        form.reset();
        search.focus();
    });

    update();
})();
