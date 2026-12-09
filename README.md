# PIL Term Game

A multiple-choice game for learning Public International Law, one week at a time.

**Play it:** https://nhi312.github.io/pil-term-game/

## What's in it

- **Weeks 1, 2, 4, 6, 8, 9, 10, 11, 12**, plus a mixed deck of everything.
- **261 terms from Weeks 1–10** (154 of them from Weeks 1–8). Each time a term comes up it is asked in one of eight forms: term → meaning, meaning → term, like-I'm-5 → term, real example → term, term → like-I'm-5, term → real example, true/false (sometimes with another term's meaning swapped in) and matching pairs.
- **303 hand-written questions** (28–51 per week). Most are cases and scenarios where you decide which term, rule or principle applies, plus true/false, fill in the blank, odd one out, spot the difference and quick facts.
- **56 treaty articles** named in the slides (UN Charter, ICJ Statute, VCLT, human rights treaties, Geneva Conventions and others), asked in seven forms: article → what it's about, topic → article, what it says → article, like-I'm-5 → article, slide example → article, true/false and matching pairs. Plus 30 "which article applies?" scenarios. Play them in the Article drill, the Articles style, or mixed into each week.
- **29 case files**: exam-style problem questions. Each gives a situation (genocide abroad, a strike across the Taiwan Strait, pirates, a vetoed resolution, refugees, prisoners of war…) and walks you through it in 3–4 linked steps: issue, rule, apply, conclude. A case counts as solved only if every step is right.
- **Final exam mode**: a 60-question practice paper across Weeks 1–12, laid out like an intro PIL bachelor exam: Section A (20 concepts), Section B (30 short situations) and Section C (a 10-part problem question on one fact pattern). Timed (90 minutes, auto-submits) or untimed, with a question navigator and flags, no feedback until you submit, then a score, grade, breakdown by section and week, and a full review. Misses go to Often wrong.
- **Often wrong**: every question you miss is saved with a tally of how often you missed it. Practise them all or week by week. A question leaves the list after you get it right twice in a row.
- **Flip cards** for all 261 terms, by week or all together. The front shows the term. Flip it for the like-I'm-5 version, the official meaning and the slide example. Mark each card **Still learning**, or **Got it**. Got it only counts once you answer 5 quick questions on that term (meaning, like-I'm-5, slide example, true/false, matching pair) and get all 5 right; one miss keeps it in Still learning and adds it to Often wrong. Shuffle, or hide the ones you already know. Keys: `Space` flip, `←` `→` move, `1` still learning, `2` got it. On a phone, tap to flip and swipe to move.

## How to play

- Pick a week or the mixed deck.
- Question style: **Mix it up** (alternates hand-written questions with term questions), **Cases & scenarios**, **Terms, 8 forms**, **Articles**, or **Case files**.
- Round length: 10, 20 or the whole week.
- After every answer you get the answer, the reason, a like-I'm-5 note and a real example with a plain explanation of what it is (or the slide reference).
- **Real examples are always explained.** An example like "ROC Constitution Art. 170" or "Tinoco" never appears on its own: the question, every answer option, the feedback and the flip card all say what it is and how it shows the term.
- Keyboard: `1`–`4` to answer, `Enter` for next, `Esc` back to the start.

Progress, the Often wrong list and your Got it cards are saved only in the browser on the device you use. There are no accounts or server, so other devices and other people start from zero and never see your progress. **Reset my progress** (in the progress card on the home page) wipes it on the current device.

## Files

- `index.html`, `styles.css`, `app.js`: the game (no build step)
- `data.js`: term bank (`t` term, `m` official meaning, `e` like-I'm-5, `x` real example or slide reference, `xe` plain explanation of that example; 184 terms have one)
- `questions.js`, `cases.js`: hand-written questions (`k` kind, `q` question, `o` options, `a` answer index, `why`, `eli`, `ref`)
- `articles.js`, `article-cases.js`: the 56 articles and the "which article applies?" scenarios
- `files.js`: the case files (facts plus linked steps)
- `data-w11-12.js`, `w11-12.js`: Week 11 (international criminal law) and Week 12 (refugees, law of the sea) terms, questions, articles and case files
- `exam.js`: the 60-question practice final
- `fixes.js`: rebalanced answer options so the right answer isn't simply the longest
