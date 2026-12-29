// Assembles every code sample with NASM. Skipped locally if NASM is missing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPage } from './helpers.mjs';

const hasNasm = spawnSync('nasm', ['-v']).status === 0;
const skip = !hasNasm && !process.env.CI ? 'NASM is not installed' : false;

const lesson = [...loadPage('index.html').document.querySelectorAll('pre code')].map((code) => ({
    name: `lesson: ${code.closest('figure').querySelector('figcaption').textContent}`,
    bits: Number(code.dataset.bits),
    source: code.textContent,
}));

const reference = loadPage('reference.html').X86_REFERENCE.instructions.map((entry) => ({
    name: `explorer: ${entry.name}`,
    bits: entry.bits,
    source: entry.example,
}));

for (const sample of [...lesson, ...reference]) {
    test(sample.name, { skip }, () => {
        const dir = mkdtempSync(join(tmpdir(), 'asm-'));
        try {
            const file = join(dir, 'sample.asm');
            writeFileSync(file, `${sample.source}\n`);
            assert.ok([32, 64].includes(sample.bits), 'sample needs a 32 or 64 bit mode');
            execFileSync('nasm', ['-f', `elf${sample.bits}`, '-Werror', '-o', join(dir, 'sample.o'), file], {
                stdio: 'pipe',
            });
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
}
