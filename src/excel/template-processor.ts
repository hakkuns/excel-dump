import ExcelJS from 'exceljs';
import { existsSync } from 'fs';
import type { AppConfig, TestClass, TestMethod, PlaceholderLocation } from '../types/index.js';
import { scanPlaceholders, findTemplateRow, getTemplateRowInfo } from './template-cell-scanner.js';
import { replicateTemplateRow } from './template-row-replicator.js';
import { replacePlaceholders } from './placeholder-replacer.js';

/**
 * テンプレートを使用してExcelファイルを生成
 * @param testClasses テストクラスデータ
 * @param config アプリケーション設定
 * @param outputPath 出力ファイルパス
 * @param append 追記モード
 */
export async function processWithTemplate(
  testClasses: TestClass[],
  config: AppConfig,
  outputPath: string,
  append: boolean = false
): Promise<void> {
  if (!config.template?.enabled || !config.template.filePath) {
    throw new Error('Template is not enabled or file path is not specified');
  }

  // 追記モードで既存ファイルが存在する場合
  const workbook = new ExcelJS.Workbook();
  let worksheet: ExcelJS.Worksheet;
  let templateFilePath = config.template.filePath;
  let existingDataRowCount = 0;
  let isAppendMode = false;
  let sheetName: string | undefined;

  // テンプレート情報を取得するため、テンプレートファイルを読み込む
  const templateWorkbook = new ExcelJS.Workbook();
  await templateWorkbook.xlsx.readFile(templateFilePath);
  const templateSheetName = config.template.sheetName || templateWorkbook.worksheets[0]?.name;
  const templateWorksheet = templateWorkbook.getWorksheet(templateSheetName!);
  if (!templateWorksheet) {
    throw new Error('Template worksheet not found');
  }

  if (append && existsSync(outputPath)) {
    // 既存ファイルを読み込む
    await workbook.xlsx.readFile(outputPath);

    sheetName = config.template.sheetName || workbook.worksheets[0]?.name;
    if (!sheetName) {
      throw new Error('No worksheet found in existing file');
    }

    worksheet = workbook.getWorksheet(sheetName);
    if (!worksheet) {
      throw new Error(`Worksheet "${sheetName}" not found in existing file`);
    }

    // 既存のデータ行数をカウント
    let maxRow = 0;
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > maxRow) {
        maxRow = rowNumber;
      }
    });
    existingDataRowCount = maxRow;
    isAppendMode = true;

    console.log(`  Found existing file with ${existingDataRowCount} rows`);
  } else {
    // テンプレートファイルを使用
    await workbook.xlsx.readFile(templateFilePath);

    // 対象シートを取得
    sheetName = config.template.sheetName || workbook.worksheets[0]?.name;
    if (!sheetName) {
      throw new Error('No worksheet found in template file');
    }

    worksheet = workbook.getWorksheet(sheetName);
    if (!worksheet) {
      throw new Error(`Worksheet "${sheetName}" not found in template file`);
    }
  }

  // プレースホルダーパターンを準備
  const placeholderPattern = config.template.placeholderPattern
    ? new RegExp(config.template.placeholderPattern, 'g')
    : undefined;

  // テンプレートワークシートからプレースホルダーとテンプレート行情報を取得
  const templatePlaceholders = scanPlaceholders(templateWorksheet, placeholderPattern);

  // マルチ行モードの判定
  const isMultiRowMode = config.template?.multiRowMode || false;

  if (isMultiRowMode) {
    // マルチ行モードで処理
    await processMultiRowMode(
      worksheet,
      testClasses,
      config,
      templateWorksheet,
      templatePlaceholders,
      existingDataRowCount,
      isAppendMode,
      sheetName!,
      workbook
    );

    // 不要なシートを削除（オプション）
    if (!config.output?.preserveTemplateSheets && sheetName) {
      const sheetsToRemove = workbook.worksheets.filter(
        (sheet) => sheet.name !== sheetName
      );
      for (const sheet of sheetsToRemove) {
        workbook.removeWorksheet(sheet.id);
      }
    }

    // ファイルを保存
    await workbook.xlsx.writeFile(outputPath);
    console.log(`✓ Excel file generated with multi-row template: ${outputPath}`);
    return;
  }

  if (templatePlaceholders.length === 0) {
    console.warn('Warning: No placeholders found in template');
  }

  // テンプレート行を特定
  const templateRowNumber = config.template.dataStartRow || findTemplateRow(templatePlaceholders);

  if (templateRowNumber === null) {
    throw new Error('Could not identify template row');
  }

  // テンプレート行情報を取得
  const templateRowInfo = getTemplateRowInfo(templateWorksheet, templateRowNumber, templatePlaceholders);

  // 全テストメソッドを収集
  const allTestMethods: Array<{ testMethod: TestMethod; testClass: TestClass }> = [];
  for (const testClass of testClasses) {
    for (const testMethod of testClass.methods) {
      allTestMethods.push({ testMethod, testClass });
    }
  }

  if (allTestMethods.length === 0) {
    console.warn('Warning: No test methods found');
  }

  // 追記モードの処理
  let generatedRows: number[];

  if (isAppendMode && existingDataRowCount > 0) {
    // 追記モード: 既存データの後に追加
    console.log(`  Appending ${allTestMethods.length} new methods after row ${existingDataRowCount}`);

    // 既存ワークシートの最後に新しい行を追加
    generatedRows = [];
    for (let i = 0; i < allTestMethods.length; i++) {
      const newRowNumber = existingDataRowCount + i + 1;
      worksheet.spliceRows(newRowNumber, 0, []);
      const newRow = worksheet.getRow(newRowNumber);

      // テンプレート行のスタイルをコピー
      const { copyRowStyles, copyCellStyles } = await import('./template-row-replicator.js');
      copyRowStyles(newRow, templateRowInfo);
      copyCellStyles(newRow, templateRowInfo);

      generatedRows.push(newRowNumber);
    }
  } else {
    // 通常モード: テンプレート行を削除して置き換え
    worksheet.spliceRows(templateRowNumber, 1);

    // テストメソッド数分の行を生成
    generatedRows = replicateTemplateRow(
      worksheet,
      {
        ...templateRowInfo,
        rowNumber: templateRowNumber - 1,
      },
      allTestMethods.length
    );
  }

  // 各行にデータを埋め込む
  for (let i = 0; i < allTestMethods.length; i++) {
    const { testMethod, testClass } = allTestMethods[i];
    const rowNumber = generatedRows[i];

    // 各行のプレースホルダー位置を調整
    const rowPlaceholders = templateRowInfo.placeholders.map(p => ({
      ...p,
      row: rowNumber,
    }));

    replacePlaceholders(
      worksheet,
      rowNumber,
      rowPlaceholders,
      testMethod,
      testClass
    );
  }

  // 不要なシートを削除（オプション）
  if (!config.output?.preserveTemplateSheets) {
    // テンプレートシート以外のシートを削除
    const sheetsToRemove = workbook.worksheets.filter(
      (sheet) => sheet.name !== sheetName
    );
    for (const sheet of sheetsToRemove) {
      workbook.removeWorksheet(sheet.id);
    }
  }

  // ファイルを保存
  await workbook.xlsx.writeFile(outputPath);
  console.log(`✓ Excel file generated with template: ${outputPath}`);
  console.log(`  - Test methods: ${allTestMethods.length}`);
  console.log(`  - Template: ${config.template.filePath}`);
}

/**
 * マルチ行モードでの処理
 */
async function processMultiRowMode(
  worksheet: ExcelJS.Worksheet,
  testClasses: TestClass[],
  config: AppConfig,
  templateWorksheet: ExcelJS.Worksheet,
  placeholders: PlaceholderLocation[],
  existingDataRowCount: number,
  isAppendMode: boolean,
  sheetName: string,
  workbook?: ExcelJS.Workbook
): Promise<void> {
  const { detectMultiRowTemplate, getTemplateRowGroups } = await import('./multi-row-detector.js');
  const { expandTestMethods } = await import('./multi-row-expander.js');
  const { processMultiRowTemplate } = await import('./multi-row-template-processor.js');

  // 1. マルチ行テンプレート設定を取得または自動検出
  let multiRowConfig = config.template?.multiRowConfig;
  if (!multiRowConfig) {
    multiRowConfig = detectMultiRowTemplate(templateWorksheet, placeholders);
    if (!multiRowConfig) {
      throw new Error('Could not detect multi-row template structure. Please specify multiRowConfig in config file.');
    }
  }

  // 2. テンプレート行グループを取得
  const rowGroups = getTemplateRowGroups(templateWorksheet, multiRowConfig, placeholders);

  // 3. 全テストメソッドを収集
  const allTestMethods: Array<{ testMethod: TestMethod; testClass: TestClass }> = [];
  for (const testClass of testClasses) {
    for (const testMethod of testClass.methods) {
      allTestMethods.push({ testMethod, testClass });
    }
  }

  if (allTestMethods.length === 0) {
    console.warn('Warning: No test methods found');
    return;
  }

  // 4. テストメソッドを展開
  const expandedMethods = expandTestMethods(allTestMethods);

  // 5. 挿入位置を決定
  let insertPosition: number;
  if (isAppendMode && existingDataRowCount > 0) {
    insertPosition = existingDataRowCount + 1;
    console.log(`  Appending ${expandedMethods.length} methods after row ${existingDataRowCount}`);
  } else {
    // テンプレート行を削除
    const rowsToDelete = multiRowConfig.codeLineEndRow - multiRowConfig.headerRowNumber + 1;
    worksheet.spliceRows(multiRowConfig.headerRowNumber, rowsToDelete);
    insertPosition = multiRowConfig.headerRowNumber;
  }

  // 6. マルチ行テンプレート処理
  processMultiRowTemplate(worksheet, expandedMethods, multiRowConfig, rowGroups, insertPosition);

  console.log(`✓ Multi-row template processed: ${expandedMethods.length} methods`);

  // 7. テスト対象メソッドごとのシート生成（workbookが渡されている場合のみ）
  if (workbook && testClasses.length > 0) {
    const { groupByTargetMethod } = await import('./target-method-extractor.js');
    const { generateAllMethodSheets } = await import('./method-sheet-generator.js');

    // テンプレートワークブック内の「試験項目表（メソッド名）」シートを探す
    const templateWorkbook = new ExcelJS.Workbook();
    await templateWorkbook.xlsx.readFile(config.template!.filePath);
    const methodSheetTemplate = templateWorkbook.worksheets.find(
      sheet => sheet.name.includes('試験項目表')
    );

    if (methodSheetTemplate) {
      // テスト対象メソッドごとにグループ化
      const allMethods = testClasses.flatMap(tc => tc.methods);
      const groupedMethods = groupByTargetMethod(allMethods);

      // テストメソッドから試験項番へのマップを作成
      const testNumberMap = new Map<string, number>();
      expandedMethods.forEach(expanded => {
        testNumberMap.set(expanded.testMethod.methodName, expanded.testNumber);
      });

      // 各テスト対象メソッドごとにシートを生成
      generateAllMethodSheets(
        workbook,
        methodSheetTemplate,
        groupedMethods,
        testClasses[0], // 最初のテストクラス（複数クラス対応は後で拡張可能）
        testNumberMap
      );

      // テンプレートの「試験項目表（メソッド名）」シートを削除
      const templateSheetInWorkbook = workbook.worksheets.find(
        sheet => sheet.name === '試験項目表（メソッド名）'
      );
      if (templateSheetInWorkbook) {
        workbook.removeWorksheet(templateSheetInWorkbook.id);
      }

      console.log(`✓ Generated ${groupedMethods.size} method sheets`);
    }
  }
}
