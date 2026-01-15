import ExcelJS from 'exceljs';
import { existsSync } from 'fs';
import type { TestClass } from '../types/index.js';
import { formatSheet } from './sheet-formatter.js';

/**
 * テストクラスのリストをExcelファイルに書き込み
 * @param testClasses テストクラスのリスト
 * @param outputPath 出力ファイルパス
 * @param sheetMode シートモード（single: 全テストを1シート, multiple: 1クラス1シート）
 * @param append 追記モード
 */
export async function writeToExcel(
  testClasses: TestClass[],
  outputPath: string,
  sheetMode: 'single' | 'multiple' = 'single',
  append: boolean = false
): Promise<void> {
  let workbook: ExcelJS.Workbook;

  // 追記モードで既存ファイルが存在する場合
  if (append && existsSync(outputPath)) {
    workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(outputPath);
    console.log(`  Loading existing file: ${outputPath}`);
  } else {
    workbook = new ExcelJS.Workbook();
  }

  if (sheetMode === 'single') {
    // 全テストを1シートに書き込み
    await writeSingleSheet(workbook, testClasses, append);
  } else {
    // 1クラス1シートで書き込み
    await writeMultipleSheets(workbook, testClasses, append);
  }

  // ファイルに保存
  await workbook.xlsx.writeFile(outputPath);
}

/**
 * 全テストを1シートに書き込み
 */
async function writeSingleSheet(workbook: ExcelJS.Workbook, testClasses: TestClass[], append: boolean): Promise<void> {
  let worksheet = workbook.getWorksheet('All Tests');

  if (!worksheet) {
    // シートが存在しない場合は新規作成
    worksheet = workbook.addWorksheet('All Tests');

    // ヘッダー行を追加
    worksheet.addRow([
      'File Name',
      'Class Name',
      'Method Name',
      'Annotations',
      'Display Name',
      'Source Code',
      'Line Range',
    ]);
  } else if (append) {
    console.log(`  Appending to existing sheet "All Tests"`);
  }

  // 各テストクラスのメソッドを追加
  for (const testClass of testClasses) {
    for (const method of testClass.methods) {
      worksheet.addRow([
        testClass.fileName,
        method.className,
        method.methodName,
        method.annotations.join(', '),
        method.displayName || '',
        method.sourceCode,
        `${method.lineStart}-${method.lineEnd}`,
      ]);
    }
  }

  // シートをフォーマット（追記モードでも再フォーマット）
  formatSheet(worksheet);
}

/**
 * 1クラス1シートで書き込み
 */
async function writeMultipleSheets(workbook: ExcelJS.Workbook, testClasses: TestClass[], append: boolean): Promise<void> {
  for (const testClass of testClasses) {
    // シート名を生成（クラス名を使用、特殊文字は削除）
    const sheetName = sanitizeSheetName(testClass.className);
    let worksheet = workbook.getWorksheet(sheetName);

    let startRowNumber = 1;

    if (!worksheet) {
      // シートが存在しない場合は新規作成
      worksheet = workbook.addWorksheet(sheetName);

      // ヘッダー行を追加
      worksheet.addRow([
        'No',
        'Method Name',
        'Annotations',
        'Display Name',
        'Source Code',
        'Line Range',
      ]);
    } else if (append) {
      // 既存シートに追記
      console.log(`  Appending to existing sheet "${sheetName}"`);

      // 既存の最大行番号を取得
      let maxRowNumber = 0;
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) { // ヘッダー行を除く
          const noCell = row.getCell(1);
          if (noCell.value && typeof noCell.value === 'number') {
            maxRowNumber = Math.max(maxRowNumber, noCell.value);
          }
        }
      });
      startRowNumber = maxRowNumber + 1;
    }

    // メソッドを追加
    let rowNumber = startRowNumber;
    for (const method of testClass.methods) {
      worksheet.addRow([
        rowNumber++,
        method.methodName,
        method.annotations.join(', '),
        method.displayName || '',
        method.sourceCode,
        `${method.lineStart}-${method.lineEnd}`,
      ]);
    }

    // シートをフォーマット（列構成が異なるため、専用のフォーマット関数を使用）
    formatMultipleSheetMode(worksheet);
  }
}

/**
 * シート名をサニタイズ（Excelで使用できない文字を削除）
 */
function sanitizeSheetName(name: string): string {
  // Excelで使用できない文字: \ / ? * [ ] :
  let sanitized = name.replace(/[\\\/\?\*\[\]:]/g, '_');

  // シート名は31文字まで
  if (sanitized.length > 31) {
    sanitized = sanitized.substring(0, 31);
  }

  return sanitized;
}

/**
 * 複数シートモード用のフォーマット
 */
function formatMultipleSheetMode(worksheet: ExcelJS.Worksheet): void {
  // ヘッダー行を太字に
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.commit();

  // 列幅を設定
  worksheet.columns = [
    { key: 'no', width: 5 },              // No
    { key: 'methodName', width: 30 },     // メソッド名
    { key: 'annotations', width: 30 },    // アノテーション
    { key: 'displayName', width: 35 },    // DisplayName
    { key: 'sourceCode', width: 80 },     // ソースコード
    { key: 'lineRange', width: 15 },      // 行範囲
  ];

  // ソースコードセルの折り返し設定（E列、インデックス5）
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber >= 2) {
      const cell = row.getCell(5);
      cell.alignment = {
        wrapText: true,
        vertical: 'top',
      };
    }
  });

  // ヘッダー行をフリーズ
  worksheet.views = [
    {
      state: 'frozen',
      xSplit: 0,
      ySplit: 1,
    },
  ];
}
