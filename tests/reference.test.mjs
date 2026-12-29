import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from './helpers.mjs';

function explorer(query = '') {
    const window = loadPage('reference.html', { query });
    const { document } = window;
    const names = () => [...document.querySelectorAll('#results .entry h2')].map((h) => h.textContent);
    const set = (id, value) => {
        const control = document.getElementById(id);
        control.value = value;
        control.dispatchEvent(new window.Event('input', { bubbles: true }));
    };
    return { window, document, names, set };
}

const same = (actual, expected) => assert.deepEqual([...actual].sort(), [...expected].sort());

test('every register and instruction is listed at first', () => {
    const { window, names } = explorer();
    const { registers, instructions } = window.X86_REFERENCE;
    assert.equal(names().length, registers.length + instructions.length);
});

test('a sub-register name finds its full register first', () => {
    const { names, set } = explorer();
    set('search', 'eax');
    assert.equal(names()[0], 'RAX');
    set('search', 'r10b');
    assert.equal(names()[0], 'R10');
});

test('argument registers differ between the two 64-bit conventions', () => {
    const { names, set } = explorer();
    set('type', 'argument');
    set('convention', 'sysv');
    same(names(), ['RDI', 'RSI', 'RDX', 'RCX', 'R8', 'R9']);
    set('convention', 'win64');
    same(names(), ['RCX', 'RDX', 'R8', 'R9']);
    set('convention', 'x86');
    same(names(), ['ECX', 'EDX']);
});

test('callee-saved registers follow each ABI', () => {
    const { names, set } = explorer();
    set('type', 'callee');
    set('convention', 'sysv');
    same(names(), ['RBX', 'RBP', 'RSP', 'R12', 'R13', 'R14', 'R15']);
    set('convention', 'win64');
    same(names(), ['RBX', 'RSI', 'RDI', 'RBP', 'RSP', 'R12', 'R13', 'R14', 'R15']);
    set('convention', 'x86');
    same(names(), ['EBX', 'ESI', 'EDI', 'EBP', 'ESP']);
});

test('32-bit mode leaves out x64-only entries', () => {
    const { names, set } = explorer();
    set('convention', 'x86');
    assert.ok(!names().includes('R8'));
    assert.ok(!names().includes('SYSCALL'));
});

test('search looks at descriptions too', () => {
    const { names, set } = explorer();
    set('search', 'shadow space');
    same(names(), ['RSP']);
});

test('no results shows a way back', () => {
    const { window, document, names, set } = explorer();
    set('search', 'zzzz');
    assert.equal(names().length, 0);
    assert.equal(document.getElementById('empty').hidden, false);

    document.getElementById('clear').click();
    return new Promise((resolve) => window.setTimeout(() => {
        assert.ok(names().length > 0);
        assert.equal(document.getElementById('empty').hidden, true);
        resolve();
    }, 5));
});

test('filters are read from the URL and written back to it', () => {
    const { window, names, set } = explorer('?type=argument&convention=win64');
    same(names(), ['RCX', 'RDX', 'R8', 'R9']);
    set('search', 'rcx');
    assert.equal(window.location.search, '?q=rcx&convention=win64&type=argument');
});

test('unknown URL values are ignored', () => {
    const { document } = explorer('?convention=nope&q=%3Cimg%3E');
    assert.equal(document.getElementById('convention').value, '');
    assert.equal(document.querySelectorAll('main img').length, 0);
});

test('highlighting keeps the code text unchanged', () => {
    const { window, document } = explorer();
    for (const code of document.querySelectorAll('pre code')) {
        const name = code.closest('.entry').querySelector('h2').textContent;
        const source = window.X86_REFERENCE.instructions.find((i) => i.name === name).example;
        assert.equal(code.textContent, source);
    }
    assert.ok(document.querySelector('pre .mnemonic'));
    assert.ok(document.querySelector('pre .register'));
    assert.ok(document.querySelector('pre .comment'));
});
