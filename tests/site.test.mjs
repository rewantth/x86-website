import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadPage, read, root } from './helpers.mjs';
import { JSDOM } from 'jsdom';

const pages = ['index.html', 'reference.html'];
const parse = (file) => new JSDOM(read(file)).window.document;

for (const page of pages) {
    test(`${page}: one h1 and no skipped heading levels`, () => {
        // Run the scripts so generated headings are checked too.
        const { document } = loadPage(page);
        const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
            .map((heading) => Number(heading.tagName[1]));

        assert.equal(levels.filter((level) => level === 1).length, 1);
        levels.forEach((level, i) => {
            if (i) assert.ok(level <= levels[i - 1] + 1, `h${levels[i - 1]} is followed by h${level}`);
        });
    });

    test(`${page}: local links, assets and anchors exist`, () => {
        const { document } = loadPage(page);
        const targets = [...document.querySelectorAll('[href], [src]')]
            .map((node) => node.getAttribute('href') ?? node.getAttribute('src'))
            .filter((target) => !/^[a-z]+:/i.test(target));

        for (const target of targets) {
            const [path, fragment] = target.split('#');
            const file = path || page;
            assert.ok(existsSync(new URL(file, root)), `missing file: ${target}`);
            if (fragment) {
                assert.ok(parse(file).getElementById(fragment), `missing anchor: ${target}`);
            }
        }
    });
}
