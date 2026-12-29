import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

export const root = new URL('../', import.meta.url);
export const read = (path) => readFileSync(new URL(path, root), 'utf8');

// Loads a page and runs its local scripts in document order, as `defer` would.
export function loadPage(file, { query = '' } = {}) {
    const dom = new JSDOM(read(file), {
        url: `https://example.test/${file}${query}`,
        runScripts: 'outside-only',
    });
    for (const script of dom.window.document.querySelectorAll('script[src]')) {
        dom.window.eval(read(script.getAttribute('src')));
    }
    return dom.window;
}
