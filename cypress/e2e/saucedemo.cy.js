/// <reference types="cypress" />

describe('Saucedemo E2E Demo', () => {
  beforeEach(() => {
    cy.visit('https://www.saucedemo.com');
  });

  it('should login and add an item to the cart', () => {
    // Login
    cy.get('[data-test="username"]').type('standard_user');
    cy.get('[data-test="password"]').type('secret_sauce');
    cy.get('[data-test="login-button"]').click();

    // Verify login success
    cy.url().should('include', '/inventory.html');
    cy.get('.title').should('contain', 'Products');

    // Add item to cart
    cy.get('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    cy.get('.shopping_cart_badge').should('have.text', '1');

    // Go to cart
    cy.get('.shopping_cart_link').click();
    cy.get('.inventory_item_name').should('contain', 'Sauce Labs Backpack');
  });

  it('should fail login with invalid credentials', () => {
    cy.get('[data-test="username"]').type('invalid_user');
    cy.get('[data-test="password"]').type('wrong_password');
    cy.get('[data-test="login-button"]').click();

    cy.get('[data-test="error"]').should('be.visible')
      .and('contain', 'Username and password do not match any user in this service');
  });
});
