const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');

const STATE_FILE_RELATIVE_PATH = path.join('.cursor', 'ai-context-kit-state.json');

function readJson(filePath) {
    if (!fs.existsSync(filePath)) {
        return {};
    }

    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function formatTimestamp(date = new Date()) {
    const pad = (value) => String(value).padStart(2, '0');
    return [
        date.getFullYear(),
        pad(date.getMonth() + 1),
        pad(date.getDate()),
        pad(date.getHours()),
        pad(date.getMinutes()),
        pad(date.getSeconds()),
    ].join('');
}

function ensureDir(dirPath) {
    fs.mkdirSync(dirPath, { recursive: true });
}

function pathExists(targetPath) {
    return fs.existsSync(targetPath);
}

function removeIfExists(targetPath) {
    if (pathExists(targetPath)) {
        fs.rmSync(targetPath, { recursive: true, force: true });
    }
}

function readLocalHash(metaFilePath) {
    if (!fs.existsSync(metaFilePath)) {
        return '';
    }

    const content = fs.readFileSync(metaFilePath, 'utf8');
    const match = content.match(/^hash=(.+)$/m);
    return match ? match[1].trim() : '';
}

function writeUpdateMeta(metaDir, payload) {
    if (!payload.hash) {
        return;
    }

    ensureDir(metaDir);
    const metaContent = [
        `repo_url=${payload.repoUrl || ''}`,
        `branch=${payload.branch || ''}`,
        `kit_path=${payload.kitPath || ''}`,
        `hash=${payload.hash}`,
        `updated_at=${new Date().toISOString()}`,
    ].join('\n');

    fs.writeFileSync(path.join(metaDir, '.update-meta'), `${metaContent}\n`, 'utf8');
}

function hasCommand(command) {
    const result = spawnSync(command, ['--version'], {
        stdio: 'ignore',
    });
    return result.status === 0;
}

function getRemoteHash(repoUrl, branch) {
    try {
        const output = execFileSync('git', ['ls-remote', repoUrl, `refs/heads/${branch}`], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        if (!output) {
            return '';
        }
        return output.split(/\s+/)[0] || '';
    } catch {
        return '';
    }
}

function cloneLatestRepo(repoUrl, branch, targetDir) {
    execFileSync('git', ['clone', '--depth', '1', '--branch', branch, repoUrl, targetDir], {
        stdio: 'ignore',
    });
}

function runLatestInstaller(latestDir, targetDir, env) {
    const latestCli = path.join(latestDir, 'bin', 'ai-context-kit.js');
    if (fs.existsSync(latestCli)) {
        const result = spawnSync(process.execPath, [latestCli, 'install', targetDir], {
            stdio: 'inherit',
            env,
        });
        return result.status === 0;
    }

    const legacyInstallSh = path.join(latestDir, 'install.sh');
    if (fs.existsSync(legacyInstallSh)) {
        const result = spawnSync('bash', [legacyInstallSh, targetDir], {
            stdio: 'inherit',
            env,
        });
        return result.status === 0;
    }

    return false;
}

function selfUpdateIfNeeded(context) {
    const { manifest, options, kitDir, targetDir, logger = console.log } = context;

    if (options.skipUpdate || process.env.AI_CONTEXT_INTERNAL_UPDATE === '1') {
        return false;
    }

    const update = manifest.update || {};
    if (update.enabled === false) {
        logger('[ai-context-kit] update check disabled');
        return false;
    }

    const repoUrl = update.repo_url || '';
    if (!repoUrl) {
        logger('[ai-context-kit] update repo is not configured, skip update check');
        return false;
    }

    if (!hasCommand('git')) {
        logger('[ai-context-kit] git is unavailable, skip update check');
        return false;
    }

    const branch = update.branch || 'main';
    const kitPath = update.kit_path || 'ai-context-kit';
    const remoteHash = getRemoteHash(repoUrl, branch);
    if (!remoteHash) {
        logger('[ai-context-kit] failed to fetch remote hash, skip update check');
        return false;
    }

    const localHash = readLocalHash(path.join(kitDir, '.update-meta'));
    if (localHash === remoteHash) {
        logger('[ai-context-kit] already up to date');
        return false;
    }

    logger(`[ai-context-kit] update detected, pulling latest kit from ${branch}`);
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-context-kit-'));

    try {
        cloneLatestRepo(repoUrl, branch, path.join(tempDir, 'repo'));
        const latestDir = path.join(tempDir, 'repo', kitPath);
        if (!fs.existsSync(latestDir)) {
            logger('[ai-context-kit] latest kit path is missing, continue with local version');
            return false;
        }

        const env = {
            ...process.env,
            AI_CONTEXT_INTERNAL_UPDATE: '1',
            AI_CONTEXT_META_DIR: kitDir,
            AI_CONTEXT_REMOTE_HASH: remoteHash,
            AI_CONTEXT_REMOTE_REPO_URL: repoUrl,
            AI_CONTEXT_REMOTE_BRANCH: branch,
            AI_CONTEXT_REMOTE_KIT_PATH: kitPath,
        };

        if (runLatestInstaller(latestDir, targetDir, env)) {
            return true;
        }

        logger('[ai-context-kit] latest kit install failed, continue with local version');
        return false;
    } catch {
        logger('[ai-context-kit] failed to clone latest kit, continue with local version');
        return false;
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
}

function getStateFilePath(targetDir) {
    return path.join(targetDir, STATE_FILE_RELATIVE_PATH);
}

function readState(targetDir) {
    const stateFilePath = getStateFilePath(targetDir);
    if (!pathExists(stateFilePath)) {
        return null;
    }

    return readJson(stateFilePath);
}

function writeState(targetDir, state) {
    const stateFilePath = getStateFilePath(targetDir);
    ensureDir(path.dirname(stateFilePath));
    fs.writeFileSync(stateFilePath, `${JSON.stringify(state, null, 4)}\n`, 'utf8');
}

function removeState(targetDir) {
    removeIfExists(getStateFilePath(targetDir));
}

function assertTargetDir(targetDir) {
    if (!pathExists(targetDir) || !fs.statSync(targetDir).isDirectory()) {
        throw new Error(`[ai-context-kit] target repo does not exist: ${targetDir}`);
    }
}

function requireState(targetDir) {
    const state = readState(targetDir);
    if (!state) {
        throw new Error('[ai-context-kit] kit is not installed in this target repo');
    }
    return state;
}

function collectFiles(rootDir) {
    const files = [];

    const walk = (currentPath) => {
        const stat = fs.statSync(currentPath);
        if (stat.isDirectory()) {
            for (const entry of fs.readdirSync(currentPath)) {
                walk(path.join(currentPath, entry));
            }
            return;
        }

        files.push(currentPath);
    };

    if (pathExists(rootDir)) {
        walk(rootDir);
    }

    return files;
}

function getManagedEntries(templateDir, targetDir) {
    const entries = [];
    const addEntry = (sourcePath, targetPath) => {
        entries.push({
            sourcePath,
            targetPath,
            disabledPath: `${targetPath}.disabled-by-ai-context-kit`,
        });
    };

    addEntry(
        path.join(templateDir, '.cursor', 'rules', 'low-token-context-routing.mdc'),
        path.join(targetDir, '.cursor', 'rules', 'low-token-context-routing.mdc')
    );
    addEntry(
        path.join(templateDir, '.cursor', 'rules', 'context-expansion-guardrails.mdc'),
        path.join(targetDir, '.cursor', 'rules', 'context-expansion-guardrails.mdc')
    );

    const docsRoot = path.join(templateDir, 'docs', 'ai-context');
    for (const sourcePath of collectFiles(docsRoot)) {
        const relativePath = path.relative(docsRoot, sourcePath);
        addEntry(sourcePath, path.join(targetDir, 'docs', 'ai-context', relativePath));
    }

    return entries;
}

function createBackupIfNeeded(targetPath, timestamp, existingEntry, logger = console.log) {
    if (!pathExists(targetPath)) {
        return existingEntry?.backupPath || '';
    }

    if (existingEntry) {
        return existingEntry.backupPath || '';
    }

    const backupPath = `${targetPath}.bak.${timestamp}`;
    fs.copyFileSync(targetPath, backupPath);
    logger(`[ai-context-kit] backup: ${targetPath} -> ${backupPath}`);
    return backupPath;
}

function installManagedEntries(entries, stateEntries, timestamp, logger = console.log) {
    return entries.map((entry) => {
        const existingEntry = stateEntries.get(entry.targetPath);
        removeIfExists(entry.disabledPath);
        ensureDir(path.dirname(entry.targetPath));

        const backupPath = createBackupIfNeeded(
            entry.targetPath,
            timestamp,
            existingEntry,
            logger
        );

        fs.copyFileSync(entry.sourcePath, entry.targetPath);
        logger(`[ai-context-kit] install: ${entry.targetPath}`);

        return {
            targetPath: entry.targetPath,
            disabledPath: entry.disabledPath,
            backupPath,
        };
    });
}

function setManagedEntriesEnabled(entries, enabled, logger = console.log) {
    for (const entry of entries) {
        if (enabled) {
            if (pathExists(entry.disabledPath)) {
                ensureDir(path.dirname(entry.targetPath));
                removeIfExists(entry.targetPath);
                fs.renameSync(entry.disabledPath, entry.targetPath);
                logger(`[ai-context-kit] enable: ${entry.targetPath}`);
            }
            continue;
        }

        if (pathExists(entry.targetPath)) {
            ensureDir(path.dirname(entry.disabledPath));
            removeIfExists(entry.disabledPath);
            fs.renameSync(entry.targetPath, entry.disabledPath);
            logger(`[ai-context-kit] disable: ${entry.targetPath}`);
        }
    }
}

function installKit(rawOptions = {}) {
    const kitDir = rawOptions.kitDir || path.resolve(__dirname, '..');
    const templateDir = path.join(kitDir, 'templates');
    const manifestPath = path.join(kitDir, 'manifest.json');
    const manifest = readJson(manifestPath);
    const options = {
        targetDir: rawOptions.targetDir ? path.resolve(rawOptions.targetDir) : process.cwd(),
        skipUpdate: rawOptions.skipUpdate === true,
        tokenOptimize: rawOptions.tokenOptimize,
    };
    const logger = rawOptions.logger || console.log;
    const timestamp = formatTimestamp();

    assertTargetDir(options.targetDir);

    if (selfUpdateIfNeeded({ manifest, options, kitDir, targetDir: options.targetDir, logger })) {
        return;
    }

    const existingState = readState(options.targetDir);
    const stateEntries = new Map(
        (existingState?.managedFiles || []).map((item) => [item.targetPath, item])
    );
    const managedEntries = getManagedEntries(templateDir, options.targetDir);
    const installedEntries = installManagedEntries(managedEntries, stateEntries, timestamp, logger);
    const shouldEnable =
        typeof options.tokenOptimize === 'boolean'
            ? options.tokenOptimize
            : existingState?.enabled !== false;

    setManagedEntriesEnabled(installedEntries, shouldEnable, logger);

    const updatePayload = {
        hash: process.env.AI_CONTEXT_REMOTE_HASH || '',
        repoUrl: process.env.AI_CONTEXT_REMOTE_REPO_URL || manifest.update?.repo_url || '',
        branch: process.env.AI_CONTEXT_REMOTE_BRANCH || manifest.update?.branch || '',
        kitPath: process.env.AI_CONTEXT_REMOTE_KIT_PATH || manifest.update?.kit_path || '',
    };

    writeUpdateMeta(process.env.AI_CONTEXT_META_DIR || kitDir, updatePayload);
    writeState(options.targetDir, {
        version: manifest.version || '',
        enabled: shouldEnable,
        installedAt: existingState?.installedAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        managedFiles: installedEntries,
    });
    logger('[ai-context-kit] done');
}

function disableKit(rawOptions = {}) {
    const targetDir = rawOptions.targetDir ? path.resolve(rawOptions.targetDir) : process.cwd();
    const logger = rawOptions.logger || console.log;
    const state = requireState(targetDir);

    setManagedEntriesEnabled(state.managedFiles || [], false, logger);
    state.enabled = false;
    state.updatedAt = new Date().toISOString();
    writeState(targetDir, state);
    logger('[ai-context-kit] disabled');
}

function enableKit(rawOptions = {}) {
    const targetDir = rawOptions.targetDir ? path.resolve(rawOptions.targetDir) : process.cwd();
    const logger = rawOptions.logger || console.log;
    const state = requireState(targetDir);

    setManagedEntriesEnabled(state.managedFiles || [], true, logger);
    state.enabled = true;
    state.updatedAt = new Date().toISOString();
    writeState(targetDir, state);
    logger('[ai-context-kit] enabled');
}

function uninstallKit(rawOptions = {}) {
    const targetDir = rawOptions.targetDir ? path.resolve(rawOptions.targetDir) : process.cwd();
    const logger = rawOptions.logger || console.log;
    const state = requireState(targetDir);

    for (const entry of state.managedFiles || []) {
        if (pathExists(entry.targetPath)) {
            fs.rmSync(entry.targetPath, { force: true });
            logger(`[ai-context-kit] remove: ${entry.targetPath}`);
        }

        if (pathExists(entry.disabledPath)) {
            fs.rmSync(entry.disabledPath, { force: true });
            logger(`[ai-context-kit] remove: ${entry.disabledPath}`);
        }

        if (entry.backupPath && pathExists(entry.backupPath)) {
            ensureDir(path.dirname(entry.targetPath));
            fs.renameSync(entry.backupPath, entry.targetPath);
            logger(`[ai-context-kit] restore: ${entry.targetPath}`);
        }
    }

    removeState(targetDir);
    logger('[ai-context-kit] uninstalled');
}

function getStatus(rawOptions = {}) {
    const targetDir = rawOptions.targetDir ? path.resolve(rawOptions.targetDir) : process.cwd();
    const state = readState(targetDir);

    if (!state) {
        return {
            installed: false,
            enabled: false,
            managedFileCount: 0,
        };
    }

    return {
        installed: true,
        enabled: state.enabled !== false,
        version: state.version || '',
        installedAt: state.installedAt || '',
        updatedAt: state.updatedAt || '',
        managedFileCount: Array.isArray(state.managedFiles) ? state.managedFiles.length : 0,
    };
}

module.exports = {
    installKit,
    disableKit,
    enableKit,
    uninstallKit,
    getStatus,
};
