# Spring Test Excel Dump - AI Coding Assistant Instructions

## Project Overview

This is a TypeScript CLI tool that parses Spring Boot test files and exports them to Excel. The tool has two main processing modes: **standard mode** (direct data export) and **template mode** (Excel template-based reports with placeholders).

## Core Architecture

### Data Flow Pipeline
1. **File Resolution** (`src/utils/file-handler.ts`) - Process glob patterns and validate paths
2. **Java Parsing** (`src/parser/`) - Extract test metadata using `java-parser` library 
3. **Excel Processing** (`src/excel/`) - Either direct export or template-based generation
4. **Output** - Final Excel file with formatted test data

### Key Components

- **CLI Entry** (`src/cli.ts`) - Commander.js-based CLI with comprehensive option parsing
- **Config System** (`src/config/`) - JSON config files with search hierarchy: project root → home dir → explicit path
- **Dual Excel Modes**:
  - Standard: `excel-writer.ts` with `sheet-formatter.ts`
  - Template: Complex pipeline using `template-processor.ts` → `template-cell-scanner.ts` → `template-row-replicator.ts` → `placeholder-replacer.ts`

## Development Patterns

### TypeScript Configuration
- **ES Modules**: Uses `"type": "module"` with `.js` imports for TypeScript files
- **Build Target**: Node.js 18+ with tsup bundler
- **CLI Binary**: Generates executable with shebang via tsup banner

### Java Parsing Strategy
The tool uses a two-pass parsing approach:
```typescript
// 1. Basic metadata extraction
const testClass = parseJavaFile(filePath);
// 2. AST analysis for method details  
const { cst, sourceCode } = parseJavaFileForExtraction(filePath);
```

### Template System Architecture
Template processing is a multi-stage pipeline:
1. **Scan** - Find `{{placeholder}}` patterns in Excel cells
2. **Replicate** - Clone template rows for each test method
3. **Replace** - Substitute placeholders with actual test data
4. **Preserve** - Maintain Excel formatting (styles, borders, etc.)

### Error Handling Conventions
- Use `logger.error()` followed by `process.exit(1)` for CLI errors
- Return `null` from parsing functions for graceful degradation
- Throw errors in template processing for configuration issues

## Key File Patterns

### Configuration Files
- `.excel-dump.config.json` - Main config with template settings and output options
- Search order: current directory → home directory → `--config` parameter

### Supported Annotations Detection
The parser looks for these Spring/JUnit annotations:
```java
@Test, @ParameterizedTest, @RepeatedTest  // Test methods
@DisplayName  // Human-readable test names
@Tag  // Test categorization
@BeforeEach, @AfterEach, @BeforeAll, @AfterAll  // Lifecycle methods
```

### Excel Placeholders
When working with templates, use these exact placeholder names:
- `{{methodName}}`, `{{className}}`, `{{fileName}}`
- `{{displayName}}`, `{{annotations}}`, `{{tags}}`  
- `{{sourceCode}}`, `{{lineStart}}`, `{{lineEnd}}`, `{{lineRange}}`
- `{{packageName}}`, `{{classAnnotations}}`

## Development Workflow

### Build & Test Commands
```bash
npm run build      # tsup bundling with executable generation
npm run dev        # tsup --watch for development
npm run test       # vitest for unit tests
npm run lint       # eslint src/**/*.ts
```

### CLI Testing
```bash
# Development testing (after npm run build)
./dist/cli.js sample/**/*Test.java -o output.xlsx -v

# Template mode testing  
./dist/cli.js sample/**/*Test.java --template templates/test-report-template.xlsx
```

## Integration Points

### External Dependencies
- **ExcelJS**: Excel file manipulation with style preservation
- **java-parser**: Java AST parsing for method extraction
- **Commander.js**: CLI argument parsing and help generation
- **glob**: File pattern resolution

### File System Interactions
- Supports both relative and absolute paths in config
- Template file path resolution relative to config file location
- Append mode preserves existing Excel data when adding new test results

## Common Pitfalls

- **Import paths**: Always use `.js` extensions for TypeScript imports in ESM mode
- **Template validation**: Template files must exist and contain valid placeholders before processing
- **Sheet naming**: Excel sheet names are sanitized (special characters removed) for compatibility
- **Append mode**: Only works correctly when using same processing mode (template vs standard)