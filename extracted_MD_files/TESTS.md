# Unit Tests for ISIS SANS Slit Optimizer

This directory contains comprehensive unit tests for the SANS slit optimizer calculations and display logic.

## Test Structure

### Files


- test suite with test cases
- **`index.html`** - Main web application

## Setup

Install dependencies



## Running Tests

1)Run all tests
2)Run tests with coverage report:


## Test Coverage

The test suite includes:

### Helper Functions 

### Effective Source Determination 
- Identifies which component (Source or S1-S4) acts as the effective source
- Handles matching and non-matching slit configurations

### Slit Acceptance Analysis 
- Analyzes beam acceptance at each slit
- Identifies inactive (oversized) slits
- Finds the limiting slit that constrains the beam

### Full Calculations
- ZOOM instrument calculations
- Consistency and repeatability
- Edge cases and invariants
- Envelope and umbra/penumbra relationships

## Architecture Notes

The calculation logic is separated from UI for testability:
- `index.html` imports `calculations` and manages the UI

This separation ensures:
- Fast test execution (no browser needed)
- Easier to maintain and refactor calculations
- Clear separation of concerns
- Calculation logic is framework-agnostic

## Coverage Goals

The test suite aims for >80% code coverage on:
- Branches
- Functions
- Lines
- Statements

