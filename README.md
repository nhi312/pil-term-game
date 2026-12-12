# PIL Term Game

A multiple-choice game for learning Public International Law, one week at a time.

**Play it:** https://nhi312.github.io/pil-term-game/

## Exam format

Everything follows the format on the **Final Examination instructions page**:

- Every question has four options, **(a), (b), (c) and (d)**. There are no true/false questions.
- Each question says **(Choose one answer)** or **(Choose one or more answers)**. For "one or more", you select every option you think is right, then press **Check answer**. It is all-or-nothing like the real paper: one missing option, or one wrong option added, scores zero. No half scores.
- Between 1 and 4 options are correct on a "one or more" question, so you can't guess from a pattern.
- When a question turns on a treaty, the article text is quoted in the question, as the instructions page says the exam does.

## What's in it

- **Weeks 1, 2, 4, 6, 8, 9, 10, 11, 12 and 14**, plus a mixed deck of everything. Week 14 is diplomatic law (VCDR Arts. 22, 29, 31, Tehran Hostages, the Asylum case, Mexico v Ecuador, head of state immunity) and state responsibility (ILC Articles 2, 4, 5, 31, 49 and the MH17 case at ICAO).
- **358 terms**. Each time a term comes up it is asked in one of eight forms: term → meaning, meaning → term, like-I'm-5 → term, real example → term, term → like-I'm-5, term → real example, matching pairs (choose one) and correct pairs (choose one or more).
- **469 hand-written questions**, including **64 "choose one or more"** questions across all weeks. Most are cases and scenarios where you decide which term, rule or principle applies, plus fill in the blank, odd one out, spot the difference and quick facts.
- **86 treaty articles** named in the slides, asked in seven forms, including correct pairs (choose one or more). Plus "which article applies?" scenarios. Play them in the Article drill, the Articles style, or mixed into each week.
- **35 case files**: exam-style problems solved in 3–4 linked steps (issue, rule, apply, conclude). Week 14 adds an embassy raid and a shot-down passenger jet.
- **Final exam mode**: a fresh 60-question paper every attempt, in the real format. 90 minutes (about 90 seconds a question), timed or untimed. Questions are spread across Weeks 1–14 roughly by time spent on each topic, about a third of them "choose one or more". Navigator (underlined numbers are "one or more"), flags, and no feedback until you submit. Then a score, grade, breakdown by question type and by week, a count of "partly right" multi answers (which score zero), and a full review. Misses go to Often wrong.
- **"Choose one or more" drill**: all 64 multi-answer questions in one deck, from the exam card on the home page.
- **Often wrong**: every question you miss is saved with a tally of how often you missed it. Practise them all or week by week. A question leaves the list after you get it right twice in a row.
- **Flip cards** for every term, by week or all together. The front shows the term. Flip it for the like-I'm-5 version, the official meaning and the slide example. Mark each card **Still learning**, or **Got it**. Got it only counts once you answer 5 quick questions on that term and get all 5 right; one miss keeps it in Still learning and adds it to Often wrong. Keys: `Space` flip, `←` `→` move, `1` still learning, `2` got it. On a phone, tap to flip and swipe to move.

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
- `fixes.js`: rebalanced answer options so the right answer isn't simply the longest
