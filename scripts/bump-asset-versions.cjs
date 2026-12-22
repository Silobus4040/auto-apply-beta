#!/usr/bin/env node
// Auto cache-bust: rewrites every local "?v=..." query string in the HTML entry
// files to a hash of the referenced file's current content, so a browser that
// already cached an old copy of e.g. assets/pwa-push.js is forced to fetch the
// new one the moment that file's bytes change -- no one has to remember to
// bump a version number by hand.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const HTML_FILES = ['swipe.html', 'dashboard.html'];
// Matches src="<local-path>?v=<anything>" or src="<local-path>" (no query yet),
// only for same-origin relative paths -- never touches http(s):// CDN URLs.
const SRC_RE = /(src=")((?!https?:\/\/)[^"?]+)(\?v=[^"]*)?(")/g;

function hashFile(absPath) {
    const buf = fs.readFileSync(absPath);
    return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
}

let anyChanged = false;
for (const htmlName of HTML_FILES) {
    const htmlPath = path.join(ROOT, htmlName);
    if (!fs.existsSync(htmlPath)) continue;
    let content = fs.readFileSync(htmlPath, 'utf8');
    let fileChanged = false;

    content = content.replace(SRC_RE, (full, pre, relPath, _query, post) => {
        const assetPath = path.join(ROOT, relPath);
        if (!fs.existsSync(assetPath) || fs.statSync(assetPath).isDirectory()) return full;
        const hash = hashFile(assetPath);
        const rebuilt = `${pre}${relPath}?v=${hash}${post}`;
        if (rebuilt !== full) fileChanged = true;
        return rebuilt;
    });

    if (fileChanged) {
        fs.writeFileSync(htmlPath, content);
        anyChanged = true;
        console.log(`[bump-asset-versions] updated ${htmlName}`);
    }
}

if (!anyChanged) console.log('[bump-asset-versions] nothing to update, all versions current');
