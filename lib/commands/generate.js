'use strict';

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const { logger, createSpinner } = require('../utils/logger');
const { findProjectRoot } = require('../utils/config-finder');

// ─── Templates ────────────────────────────────────────────────────────────────

function specTemplate({ name, url, typescript }) {
    const ext = typescript ? 'cy.ts' : 'cy.js';
    const baseUrl = url || 'http://localhost:3000';
    return `/// <reference types="cypress" />

describe('${name}', () => {
  beforeEach(() => {
    cy.visit('${baseUrl}');
  });

  it('should load the page', () => {
    cy.title().should('not.be.empty');
  });

  it('should display the main heading', () => {
    cy.get('h1').should('be.visible');
  });

  it('should be responsive', () => {
    cy.viewport(375, 667); // iPhone SE
    cy.get('body').should('be.visible');
  });
});
`;
}

function fixtureTemplate({ name }) {
    return JSON.stringify({
        id: 1,
        name: name,
        email: `${name.toLowerCase()}@example.com`,
        createdAt: new Date().toISOString(),
    }, null, 2) + '\n';
}

function commandTemplate({ name }) {
    return `// cypress/support/commands/${name}.js
// Custom Cypress commands for "${name}"

/**
 * @example cy.${name}Login('user@example.com', 'password')
 */
Cypress.Commands.add('${name}Login', (email, password) => {
  cy.session([email, password], () => {
    cy.visit('/login');
    cy.get('[data-cy="email"]').type(email);
    cy.get('[data-cy="password"]').type(password);
    cy.get('[data-cy="submit"]').click();
    cy.url().should('not.include', '/login');
  });
});

/**
 * @example cy.${name}Api('GET', '/api/users')
 */
Cypress.Commands.add('${name}Api', (method, url, body) => {
  return cy.request({ method, url, body, failOnStatusCode: false });
});
`;
}

function pageTemplate({ name }) {
    const ClassName = name.charAt(0).toUpperCase() + name.slice(1) + 'Page';
    return `// cypress/pages/${name}.page.js
// Page Object Model for "${name}" page

class ${ClassName} {
  // ─── Selectors ───────────────────────────────────────────
  get heading()     { return cy.get('h1'); }
  get submitButton(){ return cy.get('[data-cy="submit"]'); }
  get errorMessage(){ return cy.get('[data-cy="error"]'); }

  // ─── Actions ─────────────────────────────────────────────
  visit() {
    cy.visit('/${name}');
    return this;
  }

  clickSubmit() {
    this.submitButton.click();
    return this;
  }

  // ─── Assertions ──────────────────────────────────────────
  shouldBeVisible() {
    this.heading.should('be.visible');
    return this;
  }
}

module.exports = new ${ClassName}();
`;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

module.exports = async function generateCommand(opts) {
    logger.title('Cypress Validate — Generate');
    logger.divider();

    const projectRoot = findProjectRoot();
    let { name, type, dir, url, typescript } = opts;

    // If not passed via flags, use interactive prompts
    if (!name || !type) {
        try {
            const { prompt } = require('enquirer');
            const answers = await prompt([
                !name && {
                    type: 'input',
                    name: 'name',
                    message: 'File name (without extension):',
                    initial: 'example',
                    validate: (v) => v.trim() ? true : 'Name is required',
                },
                !type && {
                    type: 'select',
                    name: 'type',
                    message: 'What would you like to generate?',
                    choices: [
                        { name: 'spec', message: '📄  Spec file          (cypress/e2e/<name>.cy.js)' },
                        { name: 'fixture', message: '📦  Fixture file       (cypress/fixtures/<name>.json)' },
                        { name: 'command', message: '🔧  Custom command      (cypress/support/commands/<name>.js)' },
                        { name: 'page', message: '📐  Page Object         (cypress/pages/<name>.page.js)' },
                    ],
                },
                !url && type === 'spec' && {
                    type: 'input',
                    name: 'url',
                    message: 'Base URL for spec (optional):',
                    initial: 'http://localhost:3000',
                },
            ].filter(Boolean));
            name = answers.name || name;
            type = answers.type || type;
            url = answers.url || url;
        } catch (_) {
            // enquirer not available or TTY not supported — use defaults
            name = name || 'example';
            type = type || 'spec';
        }
    }

    // Determine output path
    let content, outPath;
    switch (type) {
        case 'spec': {
            const ext = typescript ? 'cy.ts' : 'cy.js';
            const targetDir = dir || path.join(projectRoot, 'cypress', 'e2e');
            outPath = path.join(targetDir, `${name}.${ext}`);
            content = specTemplate({ name, url, typescript });
            break;
        }
        case 'fixture': {
            const targetDir = dir || path.join(projectRoot, 'cypress', 'fixtures');
            outPath = path.join(targetDir, `${name}.json`);
            content = fixtureTemplate({ name });
            break;
        }
        case 'command': {
            const targetDir = dir || path.join(projectRoot, 'cypress', 'support', 'commands');
            outPath = path.join(targetDir, `${name}.js`);
            content = commandTemplate({ name });
            break;
        }
        case 'page': {
            const targetDir = dir || path.join(projectRoot, 'cypress', 'pages');
            outPath = path.join(targetDir, `${name}.page.js`);
            content = pageTemplate({ name });
            break;
        }
        default:
            logger.error(`Unknown type: ${type}. Use: spec | fixture | command | page`);
            process.exit(1);
    }

    const spinner = createSpinner(`Generating ${type} → ${path.relative(projectRoot, outPath)}`);
    spinner.start();

    await fs.ensureDir(path.dirname(outPath));
    await fs.writeFile(outPath, content, 'utf-8');

    spinner.succeed(chalk.green(`Generated: ${chalk.cyan(path.relative(process.cwd(), outPath))}`));
    logger.blank();
    logger.info(`Type: ${chalk.bold(type)}`);
    logger.info(`Path: ${chalk.cyan(outPath)}`);
    logger.blank();
    logger.step('Next: ' + chalk.cyan(`npx cypress-validate run --spec "${path.relative(process.cwd(), outPath)}"`));
    logger.blank();
};
