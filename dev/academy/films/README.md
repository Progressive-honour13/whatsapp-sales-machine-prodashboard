# How the 69 Academy films are made

Everything is free and runs on a normal computer. Nothing is sent to a paid service.

1. lessons.mjs reads the lessons from the database file into lessons.json
2. script.py writes the spoken text and the pictures' text into beats.json. Names that changed in the program are corrected here
3. tts.py speaks each part with Kokoro-82M (licence Apache 2.0, voice am_michael). Model files: github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0
4. shots.mjs opens the real program with invented records, marks the button a step names, and takes the picture. Copy it into dev/ to run it
5. slides.mjs draws one picture for each part, 1280 x 720
6. build.py joins pictures and voice with ffmpeg into one MP4 and one subtitle file for each lesson
7. asr.py listens to the voice with an independent speech recogniser (Whisper base.en, licence MIT) and counts the words that differ

The results are in academy-films/, with films.json as the list. The work folder is /home/claude/films in the scripts: change it to yours.

To change one lesson: correct the lesson text, run the steps for that lesson only (each script takes ids such as c02-l03), copy the two files to academy-films/ and update films.json.

A computer voice reads the films, and every film says so. Daniel Morgan is a drawn character, not a real person.
