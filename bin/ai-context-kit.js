#!/usr/bin/env node

const {
    disableKit,
    enableKit,
    getStatus,
    installKit,
    uninstallKit,
} = require('../lib/install');

function printUsage() {
    process.stdout.write(`Usage:
  ai-context-kit install [target-repo]
  ai-context-kit install --token-optimize [target-repo]
  ai-context-kit install --no-token-optimize [target-repo]
  ai-context-kit install --skip-update [target-repo]
  ai-context-kit enable [target-repo]
  ai-context-kit disable [target-repo]
  ai-context-kit uninstall [target-repo]
  ai-context-kit status [target-repo]
  ai-context-kit [target-repo]

Options:
  --token-optimize  Install with low-token rules enabled
  --no-token-optimize
                    Install with low-token rules disabled
  --skip-update   Skip remote update check and install local templates directly
  --help          Show this help message
`);
}

function parseInstallArgs(args) {
    const positional = [];
    let skipUpdate = false;
    let tokenOptimize;

    for (const arg of args) {
        if (arg === '--skip-update') {
            skipUpdate = true;
            continue;
        }

        if (arg === '--token-optimize') {
            if (tokenOptimize === false) {
                throw new Error(
                    '[ai-context-kit] --token-optimize and --no-token-optimize cannot be used together'
                );
            }
            tokenOptimize = true;
            continue;
        }

        if (arg === '--no-token-optimize') {
            if (tokenOptimize === true) {
                throw new Error(
                    '[ai-context-kit] --token-optimize and --no-token-optimize cannot be used together'
                );
            }
            tokenOptimize = false;
            continue;
        }

        if (arg === '--help' || arg === '-h') {
            printUsage();
            process.exit(0);
        }

        positional.push(arg);
    }

    if (positional.length > 1) {
        throw new Error('[ai-context-kit] too many positional arguments');
    }

    return {
        targetDir: positional[0] || process.cwd(),
        skipUpdate,
        tokenOptimize,
    };
}

function parseTargetArgs(args) {
    const positional = [];

    for (const arg of args) {
        if (arg === '--help' || arg === '-h') {
            printUsage();
            process.exit(0);
        }

        positional.push(arg);
    }

    if (positional.length > 1) {
        throw new Error('[ai-context-kit] too many positional arguments');
    }

    return {
        targetDir: positional[0] || process.cwd(),
    };
}

function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command || command === 'install') {
        const installArgs = command === 'install' ? args.slice(1) : args;
        installKit(parseInstallArgs(installArgs));
        return;
    }

    if (command === 'enable') {
        enableKit(parseTargetArgs(args.slice(1)));
        return;
    }

    if (command === 'disable') {
        disableKit(parseTargetArgs(args.slice(1)));
        return;
    }

    if (command === 'uninstall') {
        uninstallKit(parseTargetArgs(args.slice(1)));
        return;
    }

    if (command === 'status') {
        const status = getStatus(parseTargetArgs(args.slice(1)));
        process.stdout.write(`${JSON.stringify(status, null, 4)}\n`);
        return;
    }

    if (command === '--help' || command === '-h' || command === 'help') {
        printUsage();
        return;
    }

    throw new Error(`[ai-context-kit] unknown command: ${command}`);
}

try {
    main();
} catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
}
