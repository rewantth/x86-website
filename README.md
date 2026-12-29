# x86 website

A small static site about calling conventions on x86 and x64: how a function gets its arguments, where it puts the result, and who cleans up the stack. It is published at https://rewantth.github.io/x86-website/.

There are two pages. `index.html` is the lesson, with NASM examples for cdecl, stdcall, fastcall, System V and Microsoft x64, a comparison table and a five question quiz. `reference.html` is an explorer for general-purpose registers and common instructions.

## Using the explorer

Type a name or a word into the search box. Sub-register names work, so `eax`, `ax` and `al` all find RAX. Two menus narrow the list. One picks a calling convention. The other shows only argument registers, return registers, caller-saved or callee-saved registers, or one group of instructions.

The filters are kept in the address, so you can send someone a link such as `reference.html?type=callee&convention=win64`.

The explorer covers integer registers only. Floating-point and vector registers are not listed.

## Running it

The site is plain HTML, CSS and JavaScript with no build step. Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Checks

The checks need Node 22 or newer. NASM is needed to assemble the code samples; without it those tests are skipped on your machine. CI installs NASM and runs all of them.

```
npm ci
npm run check
```

This validates the HTML, tests the quiz and the explorer, assembles every code sample and checks the links.

## Layout

```
index.html               lesson and quiz
reference.html           register and instruction explorer
assets/reference-data.js explorer entries
assets/reference.js      search and filtering
assets/highlight.js      NASM syntax highlighting
assets/quiz.js           quiz
assets/styles.css        styles for both pages
tests/                   Node tests
```

To add a register or instruction, edit `assets/reference-data.js`. Give each instruction an example that assembles on its own.

## Changes in version 2

The explorer is new.

The lesson had some mistakes in its examples, now fixed. The Windows x64 example had the called function allocate the shadow space, but the caller has to do it. The seven argument System V example left the stack misaligned at the call. One 32-bit example overwrote EBX without restoring it.

The pages now work on narrow screens and follow the system light or dark setting. Code samples are real preformatted text, so copying them gives clean assembly. The header and table colors have readable contrast. The quiz says in words which answer was right, keeps keyboard focus, shows a score and can be reset.

## License

MIT. See [LICENSE](LICENSE).
