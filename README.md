# Spring Test Excel Dump

A CLI tool to parse Spring Boot unit test classes and export test methods to an Excel file.

[日本語版 README](./README.ja.md)

## Features

- Parse Java test files automatically
- Extract detailed test method information
- Export to Excel format (.xlsx)
- Excel template support (custom layout)
- Multi-row template mode for detailed test reports
- Automatic test method sheet generation
- Placeholder-based data insertion
- Style preservation (fonts, borders, background colors, etc.)
- Batch processing of multiple files
- Execute directly via `npx`
- Support for glob patterns

## Installation

```bash
npm install -g spring-test-excel-dump
```

Or use directly with `npx`:

```bash
npx spring-test-excel-dump [options] <files...>
```

## Usage

### Basic Usage

```bash
# Single file
npx spring-test-excel-dump ./UserServiceTest.java

# Multiple files with glob pattern
npx spring-test-excel-dump ./test/**/*Test.java -o output.xlsx

# With options
npx spring-test-excel-dump ./test/**/*Test.java \
  --output report.xlsx \
  --sheet-mode multiple \
  --verbose
```

## Options

| Option | Alias | Description | Default |
|--------|-------|-------------|---------|
| `--output <path>` | `-o` | Output Excel file path | `test-dump.xlsx` |
| `--sheet-mode <mode>` | `-s` | Sheet mode (`single` or `multiple`) | `multiple` |
| `--use-template` | `-t` | Use Excel template mode | `false` |
| `--config <path>` | `-c` | Config file path | - |
| `--template <path>` | | Template file path (direct specification) | - |
| `--append` | `-a` | Append to existing file instead of overwriting | `false` |
| `--verbose` | `-v` | Enable verbose logging | `false` |
| `--help` | `-h` | Display help | - |
| `--version` | | Display version | - |

### Sheet Modes

- **multiple**: One sheet per test class (recommended)
- **single**: All test methods in one sheet

### Append Mode

Using the `--append` option allows you to append new test methods to an existing Excel file.

```bash
# First run: Output UserServiceTest
npx spring-test-excel-dump sample/UserServiceTest.java -o report.xlsx

# Second run: Append ProductServiceTest
npx spring-test-excel-dump sample/ProductServiceTest.java -o report.xlsx --append

# Append in template mode
npx spring-test-excel-dump sample/NewTest.java -o report.xlsx --template ./template.xlsx --append
```

**Notes**:
- Append mode preserves existing data and adds new data at the end
- Works with both template mode and standard mode
- For processing multiple files, it's more efficient to specify all files in a single command

## Excel Template Feature

Generate test reports with custom layouts using Excel templates.

### How to Use Templates

#### 1. Using a Config File

Create `.excel-dump.config.json` in your project root:

```json
{
  "template": {
    "enabled": true,
    "filePath": "./templates/multi-row-template.xlsx",
    "sheetName": "Sheet1",
    "multiRowMode": true,
    "multiRowConfig": {
      "enabled": true,
      "headerRowNumber": 1,
      "testNumberRowNumber": 2,
      "codeLineStartRow": 3,
      "codeLineEndRow": 3,
      "spacingRows": 1
    }
  },
  "output": {
    "preserveTemplateSheets": true
  }
}
```

Execute:
```bash
npx spring-test-excel-dump ./test/**/*Test.java --use-template
```

#### 2. Direct Command Line Specification

```bash
npx spring-test-excel-dump ./test/**/*Test.java --template ./my-template.xlsx
```

### Available Placeholders

Use these placeholders in your template file:

| Placeholder | Description | Example |
|-------------|-------------|---------|
| `{{fileName}}` | Test file name | `UserServiceTest.java` |
| `{{packageName}}` | Package name | `com.example.demo.service` |
| `{{className}}` | Class name | `UserServiceTest` |
| `{{methodName}}` | Method name | `testCreateUser` |
| `{{displayName}}` | @DisplayName value | `Should create user` |
| `{{annotations}}` | Annotations (comma-separated) | `@Test, @Tag` |
| `{{sourceCode}}` | Full source code | `public void test...` |
| `{{lineStart}}` | Start line number | `26` |
| `{{lineEnd}}` | End line number | `42` |
| `{{lineRange}}` | Line range | `26-42` |
| `{{tags}}` | Tags (comma-separated) | `user, creation` |
| `{{classAnnotations}}` | Class-level annotations | `@SpringBootTest` |
| `{{testNumber}}` | Test method sequence number | `1` |
| `{{lineNumber}}` | Source code line number | `5` |
| `{{codeLine}}` | Individual source code line | `String username = "test";` |

### Creating Template Files

#### Standard Template
1. Create an Excel file
2. Design header rows
3. Place placeholders in data rows (e.g., `{{methodName}}`)
4. Style cells (fonts, borders, background colors, etc.)
5. Rows containing placeholders will be automatically replicated

#### Multi-Row Template
1. Create an Excel file with two sheets:
   - Main sheet (e.g., "Sheet1") for detailed test data
   - Method sheet (name containing "試験項目表") for test method summaries
2. In the main sheet:
   - Row 1: Header row with `{{testNumber}}`, `{{className}}` placeholders
   - Row 2: Test number row with `{{testNumber}}` placeholder
   - Row 3: Code line row with `{{lineNumber}}`, `{{codeLine}}` placeholders
3. Style each row type differently for visual distinction
4. Configure `multiRowMode: true` in config file

See `./templates/multi-row-template.xlsx` for a complete example.

### Config File Options

#### template

- `enabled` (boolean): Enable template feature
- `filePath` (string): Template file path (relative or absolute)
- `sheetName` (string, optional): Target sheet name (defaults to first sheet)
- `dataStartRow` (number, optional): Data start row (auto-detected if omitted)
- `placeholderPattern` (string, optional): Placeholder pattern (regex)

#### output

- `preserveTemplateSheets` (boolean, optional): Preserve other sheets from template file

### Config File Search Order

1. `.excel-dump.config.json` in project root (current directory)
2. `.excel-dump.config.json` in home directory
3. Path specified via `--config` option

## Excel Output Format

**Note**: Detailed layout, colors, and background colors are subject to finalization.

### Single Sheet Mode

All test methods are exported to a single sheet:

| File Name | Class Name | Method Name | Annotations | Display Name | Source Code | Line Range |
|-----------|------------|-------------|-------------|--------------|-------------|------------|
| Test1.java | TestClass1 | testMethod1 | @Test | Test case 1 | [complete code] | 10-25 |
| Test1.java | TestClass1 | testMethod2 | @Test, @Tag | Test case 2 | [complete code] | 27-45 |

### Multiple Sheet Mode

One sheet per test class:

| No | Method Name | Annotations | Display Name | Source Code | Line Range |
|----|-------------|-------------|--------------|-------------|------------|
| 1 | testMethod1 | @Test | Test case 1 | [complete code] | 10-25 |
| 2 | testMethod2 | @Test, @Tag | Test case 2 | [complete code] | 27-45 |

## Supported Annotations

- `@Test` - Basic test methods
- `@DisplayName` - Test display names
- `@Tag` - Test tags
- `@ParameterizedTest` - Parameterized tests
- `@RepeatedTest` - Repeated tests
- `@Disabled` - Disabled tests
- `@BeforeEach` / `@AfterEach` - Setup/cleanup methods
- `@BeforeAll` / `@AfterAll` - Class-level setup/cleanup

## Requirements

- Node.js >= 18.0.0

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development mode
npm run dev

# Lint
npm run lint

# Format
npm run format
```

## License

MIT
