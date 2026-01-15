import type ExcelJS from 'exceljs';
import type { TestMethod, TestClass } from '../types/index.js';

/**
 * テスト対象メソッドごとのシートを生成
 * @param workbook ワークブック
 * @param templateSheet テンプレートシート
 * @param targetMethod テスト対象メソッド名
 * @param testMethods そのメソッドをテストするテストメソッドのリスト
 * @param testClass テストクラス
 * @param testNumberMap テストメソッドから試験項番へのマップ
 */
export function generateMethodSheet(
  workbook: ExcelJS.Workbook,
  templateSheet: ExcelJS.Worksheet,
  targetMethod: string,
  testMethods: TestMethod[],
  testClass: TestClass,
  testNumberMap: Map<string, number>
): void {
  // テンプレートシートをコピー
  const newSheet = workbook.addWorksheet(`試験項目表（${targetMethod}）`);

  // テンプレートシートの全行をコピー
  templateSheet.eachRow((row, rowNumber) => {
    const newRow = newSheet.getRow(rowNumber);

    // 行の高さをコピー
    newRow.height = row.height;

    // 各セルをコピー
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const newCell = newRow.getCell(colNumber);

      // セルの値をコピー
      newCell.value = cell.value;

      // セルのスタイルをコピー
      newCell.style = {
        ...cell.style,
        numFmt: cell.numFmt,
        font: cell.font ? { ...cell.font } : undefined,
        alignment: cell.alignment ? { ...cell.alignment } : undefined,
        border: cell.border ? { ...cell.border } : undefined,
        fill: cell.fill ? { ...cell.fill } : undefined,
      };
    });

    newRow.commit();
  });

  // 列幅をコピー
  templateSheet.columns?.forEach((column, index) => {
    if (column.width) {
      newSheet.getColumn(index + 1).width = column.width;
    }
  });

  // テスト対象クラス名を設定（Row 5, Col 2）
  const classNameCell = newSheet.getRow(5).getCell(2);
  classNameCell.value = testClass.className;
  newSheet.getRow(5).commit();

  // 試験項番を設定（Row 11以降）
  // まず、既存の項番行（Row 11-15）をクリア
  for (let i = 11; i <= 15; i++) {
    const row = newSheet.getRow(i);
    row.eachCell((cell) => {
      cell.value = null;
    });
    row.commit();
  }

  // 実際のテストメソッドの項番を設定
  let currentRow = 11;
  for (const testMethod of testMethods) {
    const testNumber = testNumberMap.get(testMethod.methodName);
    if (testNumber !== undefined) {
      const row = newSheet.getRow(currentRow);
      row.getCell(1).value = testNumber;
      row.commit();
      currentRow++;
    }
  }
}

/**
 * 全テスト対象メソッドのシートを生成
 * @param workbook ワークブック
 * @param templateSheet テンプレートシート
 * @param groupedMethods テスト対象メソッドごとにグループ化されたテストメソッド
 * @param testClass テストクラス
 * @param testNumberMap テストメソッドから試験項番へのマップ
 */
export function generateAllMethodSheets(
  workbook: ExcelJS.Workbook,
  templateSheet: ExcelJS.Worksheet,
  groupedMethods: Map<string, TestMethod[]>,
  testClass: TestClass,
  testNumberMap: Map<string, number>
): void {
  for (const [targetMethod, testMethods] of groupedMethods.entries()) {
    // 'unknown' グループはスキップ
    if (targetMethod === 'unknown') {
      continue;
    }

    generateMethodSheet(
      workbook,
      templateSheet,
      targetMethod,
      testMethods,
      testClass,
      testNumberMap
    );
  }
}
