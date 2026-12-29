// Small NASM highlighter. It only wraps tokens in spans, so the text is unchanged.
(() => {
    const registers = /^([re]?[abcd]x|[abcd][lh]|[re]?(si|di|bp|sp|ip)|(si|di|bp|sp)l|r([89]|1[0-5])[dwb]?)$/i;
    const sizes = /^(byte|word|dword|qword|rel|db|dw|dd|dq)$/i;
    const mnemonics = /^(push|pop|call|ret|retn|mov|movzx|movsx|movsxd|lea|xchg|add|sub|inc|dec|imul|and|xor|cmp|test|jmp|j[a-z]{1,3}|enter|leave|syscall|nop)$/i;

    // Strings, comments, labels, numbers, words, then any other single character.
    const token = /("[^"\n]*"|'[^'\n]*')|(;[^\n]*)|([A-Za-z_.][\w.]*:)|(\b(?:0x[0-9a-f]+|\d+)\b)|([A-Za-z_.][\w.]*)|([\s\S])/gi;

    function classify(word) {
        if (registers.test(word)) return 'register';
        if (sizes.test(word)) return 'keyword';
        if (mnemonics.test(word)) return 'mnemonic';
        return '';
    }

    function highlight(element) {
        const fragment = document.createDocumentFragment();
        let plain = '';

        const flush = () => {
            if (plain) fragment.append(plain);
            plain = '';
        };

        for (const [text, string, comment, label, number, word] of element.textContent.matchAll(token)) {
            const kind = (string && 'string') || (comment && 'comment') || (label && 'label')
                || (number && 'number') || (word && classify(word));
            if (!kind) {
                plain += text;
                continue;
            }
            flush();
            const span = document.createElement('span');
            span.className = kind;
            span.textContent = text;
            fragment.append(span);
        }

        flush();
        element.replaceChildren(fragment);
    }

    window.highlightAsm = highlight;
    document.querySelectorAll('pre code').forEach(highlight);
})();
