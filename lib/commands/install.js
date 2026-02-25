'use strict';

const { execa } = require('execa');
const { logger, createSpinner } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');
const chalk = require('chalk');

module.exports = async function installCommand(opts) {
    logger.title('Cypress Validate — Install');
    logger.divider();

    const projectRoot = findProjectRoot();

    // Build the npm install command
    const versionSuffix = opts.version ? `@${opts.version}` : '';
    const pkg = `cypress${versionSuffix}`;
    const npmArgs = opts.global
        ? ['install', '-g', pkg]
        : ['install', '--save-dev', pkg];

    if (!opts.force) {
        // Check if cypress is already installed
        try {
            const { stdout } = await execa('node', ['-e', "require('cypress')"], {
                cwd: projectRoot,
                reject: false,
            });
            const spinner2 = createSpinner('Checking existing Cypress installation...');
            spinner2.start();
            const result = await execa('npx', ['cypress', 'version'], {
                cwd: projectRoot,
                reject: false,
            });
            spinner2.stop();
            if (result.exitCode === 0) {
                logger.success('Cypress is already installed: ' + chalk.cyan(result.stdout.trim()));
                logger.info('Use ' + chalk.cyan('--force') + ' to reinstall, or ' + chalk.cyan('cypress-validate verify') + ' to verify the installation.');
                return;
            }
        } catch (_) {
            // not installed, continue
        }
    }

    const spinner = createSpinner(`Installing ${chalk.cyan(pkg)}...`);
    spinner.start();

    try {
        await execa('npm', npmArgs, {
            cwd: projectRoot,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        spinner.succeed(chalk.green(`Successfully installed ${pkg}`));
    } catch (err) {
        spinner.fail(chalk.red('Installation failed'));
        logger.error(err.message);
        process.exit(1);
    }

    // Run verify after install
    logger.blank();
    logger.step('Running ' + chalk.cyan('cypress verify') + ' ...');
    const verifySpinner = createSpinner('Verifying Cypress...');
    verifySpinner.start();
    try {
        const verifyResult = await execa('npx', ['cypress', 'verify'], {
            cwd: projectRoot,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        verifySpinner.succeed(chalk.green('Cypress verified successfully!'));
        logger.blank();
        logger.info(verifyResult.stdout);
    } catch (err) {
        verifySpinner.fail('Cypress verification failed');
        logger.error(err.stderr || err.message);
        process.exit(1);
    }
};
