# ZDS CodeRecorder

**Developed by Zambia Digital Solutions**

ZDS CodeRecorder is a Visual Studio Code extension designed to automate code typing for coding tutorials, timelapse videos, presentations and software demonstrations.

## Features

- Automated character-by-character code typing.
- Four adjustable typing speeds.
- Configurable countdown before typing begins.
- Pause, resume and stop controls.
- Real-time typing progress.
- Automatic output verification.
- Protection against overwriting non-empty files.
- Automatic stopping when switching editors.
- External document modification detection.
- Direct integration with Visual Studio Code.

## Installation

1. Open Visual Studio Code.
2. Open the Extensions panel using `Ctrl + Shift + X`.
3. Click the three-dot menu.
4. Select **Install from VSIX**.
5. Select the ZDS CodeRecorder VSIX package.

## How to Use

1. Create and save an empty destination file.
2. Open the Command Palette using `Ctrl + Shift + P`.
3. Select `ZDS CodeRecorder: Start Typing`.
4. Choose your source code file.
5. Select your preferred typing speed.
6. Wait for the countdown and automated typing to begin.

## Typing Speeds

| Mode | Character delay |
|---|---|
| Slow | 40-80 ms |
| Normal | 10-30 ms |
| Fast | 5-15 ms |
| Turbo | 1-5 ms |

## Available Commands

- ZDS CodeRecorder: Start Typing
- ZDS CodeRecorder: Pause Typing
- ZDS CodeRecorder: Resume Typing
- ZDS CodeRecorder: Stop Typing

## Safety

The extension edits the selected VS Code document directly instead of simulating system-wide keyboard input. The source and destination must be different files, and the destination must initially be empty.

Always save important work before starting a typing session.

## Requirements

- Visual Studio Code 1.90.0 or later.
- A saved source code file.
- An empty, saved destination file.

## Release Notes

### Version 2.0.1

- Added official extension branding and icon.
- Improved project documentation.

### Version 2.0.0

- Native Visual Studio Code integration.
- Typing controls and progress indicators.
- Document protection and output verification.

## Developer

**Zambia Digital Solutions**

Building practical digital solutions through software engineering, automation and innovation.

Copyright (c) 2026 Zambia Digital Solutions.

## License

Licensed under the [MIT License](LICENSE).
