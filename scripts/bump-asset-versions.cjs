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

// App build number: open apps compare RR_APP_BUILD in their page with version.json
// and reload themselves when they differ (checkAppUpdate in swipe/dashboard.html).
// It used to be bumped by hand and got forgotten, so it is now a hash of both pages.
// Runs after the asset step above, so a changed asset also changes the build.
const BUILD_RE = /(const RR_APP_BUILD = ')([^']*)(')/;
const pages = HTML_FILES.map(name => {
    const file = path.join(ROOT, name);
    const html = fs.readFileSync(file, 'utf8');
    if (!BUILD_RE.test(html)) throw new Error(`RR_APP_BUILD not found in ${name}`);
    return { file, html };
});
const buildHash = crypto.createHash('sha256');
for (const p of pages) buildHash.update(p.html.replace(BUILD_RE, '$1$3').replace(/\r\n/g, '\n'));
const build = buildHash.digest('hex').slice(0, 12);
for (const p of pages) {
    const next = p.html.replace(BUILD_RE, (_m, pre, _old, post) => pre + build + post);
    if (next !== p.html) fs.writeFileSync(p.file, next);
}
const versionPath = path.join(ROOT, 'version.json');
const versionJson = JSON.stringify({ build }, null, 2) + '\n';
if (!fs.existsSync(versionPath) || fs.readFileSync(versionPath, 'utf8').replace(/\r\n/g, '\n') !== versionJson) {
    fs.writeFileSync(versionPath, versionJson);
    console.log(`[bump-asset-versions] app build is now ${build}`);
}
