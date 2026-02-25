'use strict';

const { execa } = require('execa');
const chalk = require('chalk');
const { logger } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');

module.exports = async function infoCommand() {
    logger.title('Cypress Validate — Info');
    logger.divider();

    const projectRoot = findProjectRoot();

    // Node & OS info
    logger.step(`Node.js:  ${chalk.cyan(process.version)}`);
    logger.step(`Platform: ${chalk.cyan(process.platform)} (${process.arch})`);
    logger.step(`CWD:      ${chalk.cyan(projectRoot)}`);
    logger.blank();

    // Cypress version
    logger.step('Fetching Cypress info...');
    logger.blank();

    try {
        const result = await execa('npx', ['cypress', 'info'], {
            cwd: projectRoot,
            stdio: ['ignore', 'pipe', 'pipe'],
            reject: false,
        });

        if (result.exitCode === 0) {
            const lines = result.stdout.split('\n');
            lines.forEach((line) => {
                if (line.trim()) {
                    if (line.includes('Cypress:')) {
                        console.log('  ' + chalk.bold.cyan(line));
                    } else if (line.includes('✔') || line.includes('✓')) {
                        console.log('  ' + chalk.green(line));
                    } else if (line.includes('✖') || line.includes('✗')) {
                        console.log('  ' + chalk.red(line));
                    } else {
                        console.log('  ' + chalk.gray(line));
                    }
                }
            });
        } else {
            logger.warn('Could not retrieve full Cypress info. Is Cypress installed?');
            logger.info('Install with: ' + chalk.cyan('npx cypress-validate install'));
        }
    } catch (err) {
        logger.error('Failed to run cypress info: ' + err.message);
    }

    logger.blank();
    logger.divider();

    // package.json cypress version
    try {
        const pkg = require(`${projectRoot}/package.json`);
        const cyVersion =
            (pkg.devDependencies && pkg.devDependencies.cypress) ||
            (pkg.dependencies && pkg.dependencies.cypress) ||
            'not found in package.json';
        logger.info(`Cypress in package.json: ${chalk.cyan(cyVersion)}`);
    } catch (_) { }

    logger.blank();
};
