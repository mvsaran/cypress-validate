'use strict';

const { execa } = require('execa');
const fs = require('fs-extra');
const path = require('path');
const os = require('os');
const chalk = require('chalk');
const { logger, createSpinner } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');

module.exports = async function screenshotCommand(opts) {
    logger.title('Cypress Validate — Screenshot');
    logger.divider();
    logger.step(`URL:      ${chalk.cyan(opts.url)}`);
    logger.step(`Output:   ${chalk.cyan(opts.output)}`);
    logger.step(`Browser:  ${chalk.cyan(opts.browser)}`);
    if (opts.fullPage) logger.step('Full-page: enabled');
    logger.divider();
    logger.blank();

    const projectRoot = findProjectRoot();

    // Parse viewport
    let viewportWidth = 1280;
    let viewportHeight = 720;
    if (opts.viewport) {
        const parts = opts.viewport.split('x');
        viewportWidth = parseInt(parts[0], 10) || 1280;
        viewportHeight = parseInt(parts[1], 10) || 720;
    }

    // Build a temporary spec file
    const tmpDir = path.join(os.tmpdir(), 'cypress-validate-screenshot');
    await fs.ensureDir(tmpDir);
    const specsDir = path.join(tmpDir, 'cypress', 'e2e');
    await fs.ensureDir(specsDir);

    const outputAbs = path.resolve(process.cwd(), opts.output);
    await fs.ensureDir(path.dirname(outputAbs));

    const tempSpec = path.join(specsDir, '__screenshot__.cy.js');
    const specContent = `
/// <reference types="cypress" />
describe('cypress-validate screenshot', () => {
  it('captures a screenshot of ${opts.url}', () => {
    cy.viewport(${viewportWidth}, ${viewportHeight});
    cy.visit(${JSON.stringify(opts.url)});
    cy.screenshot('screenshot', {
      capture: ${opts.fullPage ? "'fullPage'" : "'viewport'"},
    });
  });
});
`;
    await fs.writeFile(tempSpec, specContent, 'utf-8');

    // Write a temporary cypress config
    const tmpConfigPath = path.join(tmpDir, 'cypress.config.js');
    const screenshotDir = path.dirname(outputAbs);
    await fs.writeFile(tmpConfigPath, `
const { defineConfig } = require('cypress');
module.exports = defineConfig({
  e2e: {
    supportFile: false,
    screenshotsFolder: ${JSON.stringify(screenshotDir)},
    video: false,
  },
});
`, 'utf-8');

    const spinner = createSpinner('Taking screenshot...');
    spinner.start();

    const cypressBin = path.join(projectRoot, 'node_modules', '.bin', 'cypress');

    try {
        await execa(cypressBin, [
            'run',
            '--spec', tempSpec,
            '--config-file', tmpConfigPath,
            '--browser', opts.browser,
            '--headless',
        ], {
            cwd: tmpDir,
            stdio: ['ignore', 'pipe', 'pipe'],
        });

        // Move screenshot to intended output location
        const generatedScreenshot = path.join(screenshotDir, 'cypress-validate screenshot', 'screenshot.png');
        if (await fs.pathExists(generatedScreenshot)) {
            await fs.move(generatedScreenshot, outputAbs, { overwrite: true });
        }

        spinner.succeed(chalk.green('Screenshot saved!'));
        logger.blank();
        logger.info(`File: ${chalk.cyan(outputAbs)}`);
    } catch (err) {
        spinner.fail(chalk.red('Screenshot failed'));
        logger.error(err.message);
        logger.warn('Ensure Cypress is installed: ' + chalk.cyan('npx cypress-validate install'));
        process.exit(1);
    } finally {
        await fs.remove(tmpDir).catch(() => { });
    }

    logger.blank();
};
