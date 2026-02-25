'use strict';

const { execa } = require('execa');
const path = require('path');
const { logger } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');
const chalk = require('chalk');

module.exports = async function openCommand(opts) {
    const projectRoot = findProjectRoot();

    logger.title('Cypress Validate — Open (Interactive Test Runner)');
    logger.divider();
    logger.step(`Mode:     ${chalk.cyan('Interactive / GUI')}`);
    if (opts.browser) logger.step(`Browser:  ${chalk.cyan(opts.browser)}`);
    if (opts.spec) logger.step(`Spec:     ${chalk.cyan(opts.spec)}`);
    logger.divider();
    logger.blank();

    const args = ['open'];
    if (opts.browser) args.push('--browser', opts.browser);
    if (opts.spec) args.push('--spec', opts.spec);
    if (opts.config) args.push('--config', opts.config);
    if (opts.env) args.push('--env', opts.env);
    if (opts.port) args.push('--port', opts.port);

    const cypressBin = path.join(projectRoot, 'node_modules', '.bin', 'cypress');

    try {
        await execa(cypressBin, args, {
            cwd: projectRoot,
            stdio: 'inherit',
        });
    } catch (err) {
        if (err.exitCode !== undefined) {
            logger.error(`Cypress exited with code ${err.exitCode}`);
        } else {
            logger.error('Failed to open Cypress: ' + err.message);
            logger.warn('Make sure Cypress is installed: ' + chalk.cyan('npx cypress-validate install'));
        }
        process.exit(err.exitCode || 1);
    }
};
