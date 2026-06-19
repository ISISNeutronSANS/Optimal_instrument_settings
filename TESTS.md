# Unit Tests for ISIS SANS Slit Optimizer

This directory contains comprehensive unit tests for the SANS slit optimizer calculations and display logic.

## Test Structure

### Files

- **`calculations.js`** - Core calculation logic extracted into a testable module (no DOM dependencies)
- **`calculations.test.js`** - Jest test suite with 40+ test cases
- **`package.json`** - npm configuration with Jest test runner
- **`index.html`** - Main web application (uses calculations.js)

## Setup

Install dependencies:

```bash
npm install
```

## Running Tests

Run all tests:

```bash
npm test
```

Run tests in watch mode (re-run on file changes):

```bash
npm run test:watch
```

Run tests with coverage report:

```bash
npm run test:coverage
```

## Test Coverage

The test suite includes:

### Helper Functions (11 tests)
- `toPositive()` - Validates and coerces positive values
- `clamp()` - Constrains values to a range
- `nearlyEqual()` - Floating-point equality with tolerance

### Effective Source Determination (4 tests)
- Identifies which component (Source or S1-S4) acts as the effective source
- Handles matching and non-matching slit configurations

### Slit Acceptance Analysis (3 tests)
- Analyzes light acceptance at each slit
- Identifies inactive (oversized) slits
- Finds the limiting slit that constrains the beam

### Interval Functions (6 tests)
- `unionWidth()` - Width of combined intervals
- `intersectionWidth()` - Overlap of intervals
- `beamEnvelope()` - Min/max bounds of beam

### Warning Detection (3 tests)
- Detects imbalanced slit configurations
- Deduplicates and preserves warning order

### Full Calculations (7 tests)
- LARMOR instrument calculations
- ZOOM instrument calculations
- Consistency and repeatability
- Edge cases and invariants
- Envelope and umbra/penumbra relationships

### Source Height & S1 Synchronization (1 test)
- Validates that S1 opening is always synchronized with source height

## Key Test Scenarios

1. **Default Configuration** - Both LARMOR and ZOOM instruments with standard 20mm openings
2. **Edge Cases** - Minimum source heights (0.1mm), maximum values (30mm)
3. **Imbalanced Configurations** - Testing warning detection
4. **Invariants** - Ensuring physical constraints (umbra ≤ penumbra, min ≤ max)
5. **Repeatability** - Same input always produces identical output
6. **Synchronization** - Source height always matches S1 opening

## Test Results

Expected output when running `npm test`:

```
PASS  calculations.test.js
  Helper Functions
    toPositive
      ✓ returns valid positive numbers
      ✓ returns fallback for invalid values
      ...
  ✓ All tests passing
  
Test Suites: 1 passed, 1 total
Tests:       40 passed, 40 total
```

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
4. Run `npm test` to verify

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

Run `npm run test:coverage` to see detailed coverage report.
