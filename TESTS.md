# Unit Tests for ISIS SANS Slit Optimizer

This directory contains comprehensive unit tests for the SANS slit optimizer calculations and display logic.

## Test Structure

### Files

- **`calculations.js`** - Core calculation logic extracted into a testable module (no DOM dependencies)
- **`calculations.test.js`** - test suite with test cases
- **`package.json`** - configuration with test runner
- **`index.html`** - Main web application (uses calculations.js)

## Setup

Install dependencies:



## Running Tests

Run all tests:


Run tests in watch mode (re-run on file changes):


Run tests with coverage report:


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

The calculation logic is separated from the DOM for testability:
- `calculations.js` contains pure functions (no DOM dependencies)
- `index.html` imports `calculations.js` and manages the UI
- Tests run `calculations.js` in Node.js environment

This separation ensures:
- Fast test execution (no browser needed)
- Easier to maintain and refactor calculations
- Clear separation of concerns
- Calculation logic is framework-agnostic

## Integration with HTML

To use the extracted calculations in the HTML file, add this to `index.html`:

```html
<script src="calculations.js"></script>
```

Then update the existing calculation functions in the HTML to use the module's exports.

## Adding New Tests

When adding new calculation functions:

1. Add the function to `calculations.js`
2. Export it in the module.exports section
3. Add test cases in `calculations.test.js`
4. Run test to verify

Example:

```javascript
// calculations.js
function newFunction(input) {
  // implementation
  return result;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    // ... existing exports
    newFunction
  };
}

// calculations.test.js
const { newFunction } = require("./calculations.js");

describe("New Function", () => {
  test("should do something", () => {
    expect(newFunction(input)).toBe(expectedOutput);
  });
});
```

## Coverage Goals

The test suite aims for >80% code coverage on:
- Branches
- Functions
- Lines
- Statements

