Feature: SENTINEL OWASP Juice Shop Functional Testing

  As a customer
  I want to use the online shopping application
  So that I can register, log in, search and purchase products

  @TES-72
  Scenario: Successful user registration
    Given the user is on the registration page
    And the user has a unique email address
    When the user enters valid registration details
    And submits the registration form
    Then the user account should be created successfully

  @TES-89
  Scenario: Registration rejects a password shorter than 5 characters
    Given the user is on the registration page
    When the user enters a password containing 4 characters
    And completes the remaining required fields
    Then registration should be prevented

  @TES-181
  Scenario: Successful login
    Given a registered user is on the login page
    When the user enters valid login credentials
    Then the user should be authenticated successfully

  @TES-183
  Scenario: Login with an unregistered email
    Given the user is on the login page
    When the user enters an unregistered email and password
    Then the application should reject the login attempt

  @TES-235
  Scenario: Search for an existing product
    Given the product catalogue is accessible
    When the user searches for "apple"
    Then matching products should be displayed

  @TES-342
  Scenario: Add a product to the shopping basket
    Given the product catalogue is accessible
    When the user adds Apple Juice to the basket
    Then Apple Juice should appear in the shopping basket
