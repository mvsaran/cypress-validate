'use strict';

const path = require('path');
const fs = require('fs');

/**
 * Finds the Cypress config file in the current working directory or ancestors.
 * Supports: cypress.config.js, cypress.config.ts, cypress.config.mjs, cypress.config.cjs
 */
function findCypressConfig(startDir = process.cwd()) {
    const configNames = [
        'cypress.config.js',
        'cypress.config.ts',
        'cypress.config.mjs',
        'cypress.config.cjs',
    ];

    let dir = startDir;
    while (true) {
        for (const name of configNames) {
            const full = path.join(dir, name);
            if (fs.existsSync(full)) return full;
        }
        const parent = path.dirname(dir);
        if (parent === dir) break; // reached filesystem root
        dir = parent;
    }
    return null;
}

/**
 * Returns the directory containing the Cypress config.
 */
function findProjectRoot() {
    const config = findCypressConfig();
    return config ? path.dirname(config) : process.cwd();
}

/**
 * Returns the path to the last-run results JSON (written after each run).
 */
function lastRunResultsPath(projectRoot = findProjectRoot()) {
    return path.join(projectRoot, '.cypress-validate', 'last-run.json');
}

module.exports = { findCypressConfig, findProjectRoot, lastRunResultsPath };
