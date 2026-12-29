// Loaded with `defer`, so the document is parsed before this runs.
(() => {
    const questions = [...document.querySelectorAll('.question')];
    const score = document.getElementById('score');
    const reset = document.getElementById('reset-quiz');

    function mark(button, state, label) {
        button.dataset.state = state;
        const note = document.createElement('span');
        note.className = 'mark';
        note.textContent = ` (${label})`;
        button.append(note);
    }

    function updateScore() {
        const answered = questions.filter((q) => q.dataset.result);
        const right = answered.filter((q) => q.dataset.result === 'correct').length;
        reset.hidden = answered.length === 0;
        score.textContent = answered.length === questions.length
            ? `You scored ${right} out of ${questions.length}.`
            : '';
    }

    function answer(question, selected) {
        if (question.dataset.result) return;

        const choices = [...question.querySelectorAll('.choice')];
        const correct = choices.find((c) => c.dataset.option === question.dataset.answer);
        const isCorrect = selected === correct;
        const result = isCorrect ? 'correct' : 'incorrect';
        const feedback = question.querySelector('.feedback');
        const message = isCorrect
            ? 'Correct answer.'
            : `Wrong answer. The correct answer is ${correct.textContent}.`;

        question.dataset.result = result;
        // aria-disabled keeps keyboard focus on the chosen button.
        choices.forEach((c) => c.setAttribute('aria-disabled', 'true'));
        if (!isCorrect) mark(selected, 'incorrect', 'your answer');
        mark(correct, 'correct', 'correct');

        feedback.dataset.state = result;
        feedback.textContent = message;
        updateScore();
    }

    questions.forEach((question) => {
        question.addEventListener('click', (event) => {
            const button = event.target.closest('.choice');
            if (button) answer(question, button);
        });
    });

    reset.addEventListener('click', () => {
        questions.forEach((question) => {
            delete question.dataset.result;
            question.querySelectorAll('.choice').forEach((choice) => {
                choice.removeAttribute('aria-disabled');
                delete choice.dataset.state;
                choice.querySelector('.mark')?.remove();
            });
            const feedback = question.querySelector('.feedback');
            delete feedback.dataset.state;
            feedback.textContent = '';
        });
        updateScore();
        questions[0].querySelector('.choice').focus();
    });
})();
