
const vscode = require("vscode");

let session = null;
let statusBar;

const speeds = {
    slow: [40, 80],
    normal: [10, 30],
    fast: [5, 15],
    turbo: [1, 5]
};

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function randomDelay(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateStatus(message) {
    statusBar.text = `$(keyboard) ZDS: ${message}`;
    statusBar.show();
}

function isCancelled(current) {
    if (
        current.stopped ||
        vscode.window.activeTextEditor !== current.editor
    ) {
        current.stopped = true;
        current.paused = false;
        return true;
    }

    return false;
}

function notifyStopped() {
    vscode.window.showInformationMessage(
        "ZDS CodeRecorder: Typing stopped."
    );
}

async function startTyping() {
    if (session) {
        vscode.window.showWarningMessage(
            "A typing session is already running."
        );
        return;
    }

    const editor = vscode.window.activeTextEditor;

    if (!editor || editor.document.uri.scheme !== "file") {
        vscode.window.showErrorMessage(
            "Open an empty destination file first."
        );
        return;
    }

    if (editor.document.getText().length !== 0) {
        vscode.window.showErrorMessage(
            "The destination file must be empty."
        );
        return;
    }

    const current = {
        editor,
        paused: false,
        stopped: false
    };

    session = current;

    try {
        const files = await vscode.window.showOpenDialog({
            canSelectFiles: true,
            canSelectFolders: false,
            canSelectMany: false,
            openLabel: "Select Source Code"
        });

        if (isCancelled(current)) {
            notifyStopped();
            return;
        }

        if (!files || files.length === 0) {
            return;
        }

        if (files[0].toString() === editor.document.uri.toString()) {
            vscode.window.showErrorMessage(
                "Source and destination must be different files."
            );
            return;
        }

        const source = await vscode.workspace.openTextDocument(
            files[0]
        );

        if (isCancelled(current)) {
            notifyStopped();
            return;
        }

        const code = source.getText().replace(/\r\n?/g, "\n");
        const config = vscode.workspace.getConfiguration(
            "zdsCodeRecorder", editor.document.uri
        );
        const options = Object.keys(speeds);
        const preferred = config.get("speed", "fast");
        const initial = options.includes(preferred) ? preferred : "fast";

        const speed = await vscode.window.showQuickPick(
            [initial, ...options.filter(option => option !== initial)],
            {
                placeHolder: "Select typing speed"
            }
        );

        if (isCancelled(current)) {
            notifyStopped();
            return;
        }

        if (!speed) {
            return;
        }

        const [minDelay, maxDelay] = speeds[speed];

        const startDelay = config.get("startDelay", 5);

        if (editor.document.getText().length !== 0) {
            throw new Error(
                "Destination was modified before typing started."
            );
        }

        let expectedVersion = editor.document.version;
        let offset = 0;
        let completed = 0;

        const characters = Array.from(code);

        function checkVersion() {
            if (editor.document.version !== expectedVersion) {
                throw new Error("Destination was modified externally.");
            }
        }

        // Count only active time and keep stop responsive while paused.
        let remaining = startDelay * 1000;
        let displayed;
        while (remaining > 0 || current.paused) {
            if (isCancelled(current)) {
                notifyStopped();
                return;
            }
            checkVersion();
            if (current.paused) {
                displayed = undefined;
                await sleep(100);
                continue;
            }
            const seconds = Math.ceil(remaining / 1000);
            if (seconds !== displayed) {
                updateStatus(`Starting in ${seconds}...`);
                displayed = seconds;
            }
            const tick = Math.min(100, remaining);
            await sleep(tick);
            if (!current.paused) remaining -= tick;
        }

        // Automated typing loop.
        for (const character of characters) {
            while (current.paused && !isCancelled(current)) {
                checkVersion();
                await sleep(100);
            }

            // Check cancellation before editing.
            if (isCancelled(current)) {
                break;
            }

            // Protect against external document changes.
            checkVersion();

            const position = editor.document.positionAt(offset);

            const success = await editor.edit(
                editBuilder => {
                    editBuilder.insert(position, character);
                },
                {
                    undoStopBefore: completed === 0,
                    undoStopAfter:
                        completed === characters.length - 1
                }
            );

            // Critical: check cancellation again after await.
            if (isCancelled(current)) {
                break;
            }

            if (!success) {
                throw new Error("Unable to insert character.");
            }

            offset +=
                character === "\n" &&
                editor.document.eol === vscode.EndOfLine.CRLF
                    ? 2
                    : character.length;

            expectedVersion++;

            checkVersion();

            const nextPosition =
                editor.document.positionAt(offset);

            // Move the cursor only while the editor is active.
            editor.selection = new vscode.Selection(
                nextPosition,
                nextPosition
            );

            editor.revealRange(
                new vscode.Range(nextPosition, nextPosition),
                vscode.TextEditorRevealType
                    .InCenterIfOutsideViewport
            );

            completed++;

            const progress = Math.round(
                (completed / characters.length) * 100
            );

            if (!current.paused) {
                updateStatus(
                    `${speed.toUpperCase()} | ${progress}%`
                );
            }

            await sleep(randomDelay(minDelay, maxDelay));
        }

        // Handle intentional cancellation.
        if (isCancelled(current)) {
            notifyStopped();
            return;
        }

        // Verify the generated output.
        checkVersion();
        const actual = editor.document
            .getText()
            .replace(/\r\n?/g, "\n");

        if (actual !== code) {
            throw new Error(
                "Output differs from source code."
            );
        }

        vscode.window.showInformationMessage(
            "ZDS CodeRecorder: Completed. Output verified!"
        );

    } catch (error) {
        // Intentional cancellation is not an application error.
        if (isCancelled(current)) {
            notifyStopped();
        } else {
            vscode.window.showErrorMessage(
                `ZDS CodeRecorder: ${error.message}`
            );
        }

    } finally {
        session = null;
        updateStatus("Ready");
    }
}

function pauseTyping() {
    if (session && !session.stopped) {
        session.paused = true;
        updateStatus("Paused");
    }
}

function resumeTyping() {
    if (session && !session.stopped) {
        session.paused = false;
        updateStatus("Resuming...");
    }
}

function stopTyping() {
    if (session) {
        session.stopped = true;
        session.paused = false;
        updateStatus("Stopping...");
    }
}

function activate(context) {
    statusBar = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        100
    );

    statusBar.command = "zdsCodeRecorder.start";

    updateStatus("Ready");

    context.subscriptions.push(
        statusBar,

        vscode.commands.registerCommand(
            "zdsCodeRecorder.start",
            startTyping
        ),

        vscode.commands.registerCommand(
            "zdsCodeRecorder.pause",
            pauseTyping
        ),

        vscode.commands.registerCommand(
            "zdsCodeRecorder.resume",
            resumeTyping
        ),

        vscode.commands.registerCommand(
            "zdsCodeRecorder.stop",
            stopTyping
        ),

        // Stop typing whenever the destination editor changes.
        vscode.window.onDidChangeActiveTextEditor(editor => {
            if (session && editor !== session.editor) {
                stopTyping();
            }
        })
    );
}

function deactivate() {
    stopTyping();
}

module.exports = {
    activate,
    deactivate
};
