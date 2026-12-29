import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage } from './helpers.mjs';

function quiz() {
    const window = loadPage('index.html');
    const { document } = window;
    const questions = [...document.querySelectorAll('.question')];
    const pick = (question, option) => question.querySelector(`[data-option="${option}"]`).click();
    return { document, questions, pick };
}

test('the answer key is B, B, B, B, C', () => {
    const { questions } = quiz();
    assert.deepEqual(questions.map((q) => q.dataset.answer), ['B', 'B', 'B', 'B', 'C']);
});

test('a wrong answer is explained in text, not only in color', () => {
    const { questions, pick } = quiz();
    pick(questions[0], 'A');

    assert.equal(questions[0].querySelector('.feedback').textContent,
        'Wrong answer. The correct answer is B) cdecl.');
    assert.match(questions[0].querySelector('[data-option="A"]').textContent, /your answer/);
    assert.match(questions[0].querySelector('[data-option="B"]').textContent, /\(correct\)/);
});

test('a question can only be answered once', () => {
    const { questions, pick } = quiz();
    pick(questions[0], 'A');
    pick(questions[0], 'B');

    assert.equal(questions[0].dataset.result, 'incorrect');
});

test('the score appears after the last answer and reset clears it', () => {
    const { document, questions, pick } = quiz();
    questions.forEach((question) => pick(question, 'B'));
    const score = document.getElementById('score');
    assert.equal(score.textContent, 'You scored 4 out of 5.');

    document.getElementById('reset-quiz').click();
    assert.equal(score.textContent, '');
    assert.equal(document.querySelectorAll('[aria-disabled], [data-state], .mark').length, 0);
    assert.equal(document.getElementById('reset-quiz').hidden, true);
});
