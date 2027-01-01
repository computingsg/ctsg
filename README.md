# ctsg
Computational Thinking for Singapore

A free website with computing, coding and AI activities for every student in Singapore, from Primary 1 to JC 2, with notes for teachers.

There is no build step. Serve the folder from any web host. To try it on your own computer, run `python3 -m http.server` in the folder and open http://localhost:8000. The coding pages do not work if you open `index.html` as a file.

## What is where

| File | What it holds |
| --- | --- |
| `content.js` | Levels, the map of ideas, and the words, questions and teacher notes for each activity. In the notes, `aim` is the learning outcome. `CC` holds the 21st Century Competencies challenge for each one. `CT` names the computational thinking skill that each one practises. `MEETS` holds the few links to other subjects. |
| `play.js` | The interactive part of the Steps and Codes activities |
| `ai.js` | The interactive part of the Learning (AI) activities, and Why sorting pays (`sorting-6`) |
| `think.js` | The interactive part of the Sorting, Networks and Rules activities |
| `labs.js` | The 21 subject labs: a short thing to try for each school subject, with its lesson tip |
| `practice.js` | The puzzle makers for endless practice: `GEN` has one for each activity, at three levels. `FIG` holds the drawings that `checks.js` uses too. |
| `checks.js` | The check for each activity and for the coding missions of each level (`CHECKS`): a question on a new case, with its answers, what to ask if it goes wrong, another case, and what to leave out to make time. Teachers see it on their pages, on the class screen and on paper. |
| `missions.js` | The 24 coding missions (`MISSIONS`), the coding outcome for each level (`CODING`), the six Build with AI studios for teachers (`STUDIOS`) and the playground examples (`EXAMPLES`) |
| `packs.js` | The paper packs (`PACKS`): for one lesson at each level, the pages that a class without devices needs, with a guide for the teacher. They print from the lesson’s card on the pages for teachers. The class list, where a teacher marks each check on paper, is `classList` in `app.js`, and it fills itself from the lessons and missions. |
| `code.js` | The code editor: blocks, Python, running, checking, stepping and plain-word error messages |
| `code-worker.js` | Runs the student's Python in the background, with a small `turtle` for drawing |
| `vendor/` | Pyodide (Python for the browser) and Blockly (blocks), with their licences |
| `app.js` | Pages, questions, stars and the read-aloud buttons. `#level-3` is the page of a level, `#level-3-labs` opens it at its subject labs and `#level-3-code` at its coding missions. For teachers: `#teachers-all` is the guide for every level, `#teachers-1` to `#teachers-6` are the pages for one level each, and `#teachers` opens the level that the teacher picked last on that device. `#teachers-4-learning` opens one lesson plan on the page of its level, and `#teachers-all-learning-4` opens it in the guide. `#check-steps-4` shows the check of one activity on the class screen, and `#check-coding-4` the one for coding. Its answers stay hidden until the teacher shows them, one at a time. The part called Printing makes two sheets for every activity, lab and mission: one for the teacher, with the answers, and one for pupils, without them. It also prints each check as slips for the class. All of them are made from the same words as the page. |
| `style.css` | The look. Each level has its own colour: `.b1` to `.b6`. |
| `art/` | Characters and scenes. Characters have an age: `-p` primary, `-s` secondary, `-j` JC. `act-*` is the picture for an activity and `lab-*` for a subject lab. |
| `voice/` | Recorded read-aloud clips |
| `tools/` | Scripts that write and record the voice clips |
| `fonts/` | Nunito and Baloo 2, kept here so that pages load nothing from another company |

## Add an activity

1. Add an entry to `ACTIVITIES` in `content.js`, with an id such as `sorting-3` (idea, then level 1 to 6). The title comes from `MAP`. In `teach`, write `aim` as what a student can do after the activity. It appears in the activity’s notes, on the page for teachers of that level, and under Learning outcomes in the guide for all levels.
2. Add its check to `CHECKS` in `checks.js`, with the same id. Use a case that the activity, its questions and its practice do not use, and test every part of the outcome. The notes at the top of the file say what each part is for.
3. Add a challenge with the same id to `CC`, and its thinking skill to `CT`. If some steps of its lesson plan work on their own in ten minutes, add their numbers to `SHORT`. The page for teachers then lists them under “Ten minutes”.
4. Add a function with the same id to `PLAY` in `play.js`, `ai.js` or `think.js`. It draws into a box and calls `done()` when solved.
5. Add its picture, `art/act-<id>.webp`, 504 by 334.
6. Record the voice:
   ```
   node tools/voice-text.js > clips.json
   python tools/voice.py clips.json kokoro-v1.0.int8.onnx voices-v1.0.bin
   ```
   The two model files are in the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).

To add a subject lab, copy an entry in `labs.js`, then add `art/lab-<id>.webp` and record the voice in the same way.

To add a coding mission, copy an entry in `missions.js`. The page compares what the student's program does with what `solution` does, so check that `start` does not pass and that `solution` does. If the program must use a loop, or must not use Python’s own sorting, say so in `need`. The page looks for it in the program itself, not in its text or comments. In the notes, `teach` is the teaching point, and `look` is one thing that a teacher can see or hear while the class works. Run the program to check any answer that `look` gives. If the story ends with what the program prints, put that text in `shows`, so that it stands on a line of its own. A drawing mission needs a preview, `art/<id>.svg`.

To add a paper pack, add an entry to `PACKS` in `packs.js` with the id of the activity. `pages` lists what to print and how many copies, `lesson` has the steps with their minutes, which add up to the activity’s time, `answers()` has the answers, and `sides()` the pages for the class. Take the maps, sentences and data from the interactive part, so that paper and screen agree. Keep each page to one side of A4, and draw every line in black, because a photocopy of a photocopy loses a grey one. Then name the pack in `unplugged`, in the activity’s `teach`.

A studio in `STUDIOS` is a plan for teachers: the class plans a small program, an AI tool builds it, and the class tests and changes it. Its `ask` and `change` are requests that were run exactly as written, and the tests in the plan are the ones the built program passed. If you change a request, run it again and repeat those tests before you push. Each studio opens at `#studio-1` to `#studio-6`, and on the pages for teachers at `#teachers-4-studio` or `#teachers-all-studio-4`.

A puzzle maker returns a question, the answer, a hint and `traps` or option tips: the wrong answers that a common mistake gives, each with a hint about that mistake. For P1 to P4 the question is a fixed sentence in `STEMS`, so that it has a voice clip.

If you change words that are read aloud, delete the matching clip in `voice/` and record it again. The voice says a lone capital A as “uh”, so `tools/voice-text.js` spells the letter “eigh” for it. Write AI as it is: the voice says it correctly.

## Before you push

If you changed a `.js` or `.css` file, run `sh tools/stamp.sh`. It puts a new version number in `index.html`. Without it, the web host can serve an old script beside a new one for a few hours, and pages break.

## Choices to keep

- A learner stays in one level and follows its path in order. `path()` in `app.js` takes big ideas and subject labs in turn. The view across all levels comes later on the home page.
- Each star says what it counts: the activity is solved, its questions are answered, and they are answered with no hints. A stop on the path is done when its activity is solved, and a level ends only when every stop is done. Stars encourage a learner. The check shows what a learner can do alone.
- The check is for the teacher to give. It is not on the pages that learners use, so that the case is new to them.
- A subject lab starts from a question that the subject really asks, and shows computing at work on it. Do not squeeze a subject into a computing exercise.
- Name one computational thinking skill for each activity: the one a student really uses most. A lab gets one only if it is honest.
- Girls lead the cast, and the characters grow up with the levels.
- Obstacles are dark and paths are pale, in light and dark mode.
- Every game can be played by touch, by keyboard and with a screen reader. When a game draws its buttons again, `app.js` gives the focus to the new button with the same name, or to the nearest one. `robotGrid()` in `play.js` says its map in words, row by row. Give any new picture that a learner must read the same: words, a list or a table.
- On a phone, the trail folds to one line that opens into the names, and “Play now” (“Start” from Secondary 1) brings the game to the top of the screen.
- No page of this site sends anything to an online AI service. P1 to P3 activities do not ask pupils to use AI tools.
- A studio is a plan for teachers, not a page for learners. The teacher takes its request to an AI tool that the school has approved. Through Primary 6 the teacher works the tool, and every studio has a paper version that needs no device.
- No login. Progress and code stay on the student's device. Code runs in the student's own browser.

## Credits

The activities are original. The idea of a ladder from puzzles to code is inspired by Germany's BWINF; no BWINF task is copied. The pictures were made with ChatGPT. The voice is Kokoro (`af_heart`). Python runs with Pyodide and the blocks are Blockly; see `vendor/README.md`. This is a community project, not an official MOE or IMDA site.

## Licence

CC BY-NC-SA 4.0, except Blockly, Pyodide and the fonts, which keep their own licences. See `LICENSE`.
