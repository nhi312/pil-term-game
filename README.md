# PIL Term Game

A multiple-choice game for learning Public International Law, one week at a time.

**Play it:** https://nhi312.github.io/pil-term-game/

## Exam format

Everything follows the format on the **Final Examination instructions page**:

- Every question has four options, **(a), (b), (c) and (d)**. There are no true/false questions.
- Each question says **(Choose one answer)** or **(Choose one or more answers)**. For "one or more", you select every option you think is right, then press **Check answer**. It is all-or-nothing like the real paper: one missing option, or one wrong option added, scores zero. No half scores.
- Between 1 and 4 options are correct on a "one or more" question, so you can't guess from a pattern.
- **It is not a memory test.** When a question turns on a treaty, the article text is printed above the question (or quoted in it), and you apply it to the facts. No question asks you to name an article number.

## What's in it

**Only exam-format questions are played.** The game has 508 of them, all multiple choice: 70 "choose one or more", the rest "choose one answer". 93 of them give you the article text.

- **Weeks 1, 2, 4, 6, 8, 9, 10, 11, 12 and 14**, plus a mixed deck of everything. Week 14 is diplomatic law and state responsibility.
- **Hand-written questions** in each week: situations, cases, "which rule applies", odd one out and key rules, plus the questions written for the practice paper.
- **Question style**: all exam questions, choose one only, choose one or more only, or situations only.
- **Apply the article**: every question that gives you the article text and a set of facts (88 in the practice bank).
- **Final exam mode**: a fresh 60-question paper every attempt, in the real format. 90 minutes (about 90 seconds a question), timed or untimed. Questions are spread across Weeks 1–14 roughly by the time spent on each topic, about a third of them "choose one or more". There is a navigator (underlined numbers are "one or more") and flags, and no feedback until you submit. Then you get a score, a grade, a breakdown by question type and by week, a count of "partly right" multi answers (which score zero), and a full review. Misses go to Often wrong.
- **"Choose one or more" drill**: all 64 multi-answer questions, from the exam card.
- **Often wrong**: every question you miss, with a tally. It leaves after two right answers in a row.
- **Flip cards** for every term, for revision (not a quiz). Mark each card Still learning or Got it.

**Removed because they aren't exam format:** the generated term drills (like-I'm-5 options, matching pairs and so on), the generated article drills ("which article number says this?"; the exam gives the article text instead), the multi-step case files, 11 questions on course admin or slide wording (listed in `NOT_EXAM` in `app.js`), and 59 memory questions: every "which article applies?" question, every question whose answer is an article number or an article's wording, and pure date, count and resolution-number questions (listed in `DROP` in `apply.js`, with the reason for each).

International environmental law is on the exam's topic list but its slides weren't given to the game, so it isn't covered.

## How to play

- Pick a week or the mixed deck.
- Question style: **Mix it up** (alternates hand-written questions with term questions), **Cases & scenarios**, **Terms, 8 forms**, **Articles**, or **Case files**.
- Round length: 10, 20 or the whole week.
- After every answer you get the answer, the reason, a like-I'm-5 note and a real example with a plain explanation of what it is (or the slide reference).
- **Real examples are always explained.** An example like "ROC Constitution Art. 170" or "Tinoco" never appears on its own: the question, every answer option, the feedback and the flip card all say what it is and how it shows the term.
- Keyboard: `A`–`D` or `1`–`4` to answer (or to select on a "one or more" question), `Enter` to check or go next, `Esc` back to the start.

Progress, the Often wrong list and your Got it cards are saved only in the browser on the device you use. There are no accounts or server, so other devices and other people start from zero and never see your progress. **Reset my progress** (in the progress card on the home page) wipes it on the current device.

## Files

- `index.html`, `styles.css`, `app.js`: the game (no build step)
- `data.js`: term bank (`t` term, `m` official meaning, `e` like-I'm-5, `x` real example or slide reference, `xe` plain explanation of that example; 184 terms have one)
- `questions.js`, `cases.js`: hand-written questions (`k` kind, `q` question, `o` options, `a` answer index, `why`, `eli`, `ref`)
- `articles.js`, `article-cases.js`: the 56 articles and the "which article applies?" scenarios
- `files.js`: the case files (facts plus linked steps)
- `data-w11-12.js`, `w11-12.js`: Week 11 (international criminal law) and Week 12 (refugees, law of the sea) terms, questions, articles and case files
- `exam.js`: exam-style questions written for the practice final (drawn together with the question bank)
- `w14.js`: Week 14 terms, questions, articles and case files
- `multi.js`: the "choose one or more" questions (`a` is an array of correct indices)
- `exam-format.js`: rewrites the old true/false questions as four-option questions
- `apply.js`: the article texts, the dropped memory questions, the questions rewritten to give the article text, and the new apply-the-article questions
- `fixes.js`: rebalanced answer options so the right answer isn't simply the longest
