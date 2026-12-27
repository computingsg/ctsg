# ctsg
Computational Thinking for Singapore

A free website with computing, coding and AI activities for every student in Singapore, from Primary 1 to JC 2, with notes for teachers.

There is no build step. Open `index.html` in a browser, or serve the folder from any web host.

## What is where

| File | What it holds |
| --- | --- |
| `content.js` | Levels, the map of ideas, and the words, questions and teacher notes for each activity. `CC` holds the 21st Century Competencies challenge for each one. `CT` names the computational thinking skill that each one practises. `MEETS` holds the few links to other subjects. |
| `play.js` | The interactive part of the Steps and Codes activities |
| `ai.js` | The interactive part of the Learning (AI) activities, and Why sorting pays (`sorting-6`) |
| `think.js` | The interactive part of the Sorting, Networks and Rules activities |
| `labs.js` | The 21 subject labs: a short thing to try for each school subject, with its lesson tip |
| `app.js` | Pages, questions, stars and the read-aloud buttons |
| `style.css` | The look. Each level has its own colour: `.b1` to `.b6`. |
| `art/` | Characters and scenes. Characters have an age: `-p` primary, `-s` secondary, `-j` JC. `act-*` is the picture for an activity and `lab-*` for a subject lab. |
| `voice/` | Recorded read-aloud clips |
| `tools/` | Scripts that write and record the voice clips |

## Add an activity

1. Add an entry to `ACTIVITIES` in `content.js`, with an id such as `sorting-3` (idea, then level 1 to 6). The title comes from `MAP`.
2. Add a challenge with the same id to `CC`, and its thinking skill to `CT`.
3. Add a function with the same id to `PLAY` in `play.js`, `ai.js` or `think.js`. It draws into a box and calls `done()` when solved.
4. Add its picture, `art/act-<id>.webp`, 504 by 334.
5. Record the voice:
   ```
   node tools/voice-text.js > clips.json
   python tools/voice.py clips.json kokoro-v1.0.int8.onnx voices-v1.0.bin
   ```
   The two model files are in the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).

To add a subject lab, copy an entry in `labs.js`, then add `art/lab-<id>.webp` and record the voice in the same way.

If you change words that are read aloud, delete the matching clip in `voice/` and record it again.

## Before you push

If you changed a `.js` or `.css` file, run `sh tools/stamp.sh`. It puts a new version number in `index.html`. Without it, the web host can serve an old script beside a new one for a few hours, and pages break.

## Choices to keep

- A learner stays in one level and follows its path in order. `path()` in `app.js` takes big ideas and subject labs in turn. The view across all levels comes later on the home page.
- A subject lab starts from a question that the subject really asks, and shows computing at work on it. Do not squeeze a subject into a computing exercise.
- Name one computational thinking skill for each activity: the one a student really uses most. A lab gets one only if it is honest.
- Girls lead the cast, and the characters grow up with the levels.
- Obstacles are dark and paths are pale, in light and dark mode.
- No activity sends anything to an online AI service. P1 to P3 activities do not ask pupils to use AI tools.
- No login. Progress stays on the student's device.

## Credits

The activities are original. The idea of a ladder from puzzles to code is inspired by Germany's BWINF; no BWINF task is copied. The pictures were made with ChatGPT. The voice is Kokoro (`af_heart`). This is a community project, not an official MOE or IMDA site.
