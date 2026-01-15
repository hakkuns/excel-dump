import type ExcelJS from 'exceljs';
import type { PlaceholderLocation } from '../types/index.js';
import type { ExpandedTestMethod } from '../types/multi-row-template.ts';
import { getFieldValue, formatValue } from './placeholder-replacer.js';

/**
 * ヘッダー行のプレースホルダーを置換
 *
 * 利用可能なプレースホルダー:
 * - {{testNumber}} → テストメソッド連番
 * - {{className}} → クラス名
 * - {{methodName}} → メソッド名
 * - 他、既存のすべてのフィールド
 *
 * @param worksheet ワークシート
 * @param rowNumber 行番号
 * @param placeholders プレースホルダーのリスト
 * @param expanded 展開されたテストメソッド
 */
export function replaceHeaderPlaceholders(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  placeholders: PlaceholderLocation[],
  expanded: ExpandedTestMethod
): void {
  const targetRow = worksheet.getRow(rowNumber);

  for (const placeholder of placeholders) {
    const cell = targetRow.getCell(placeholder.col);
    const cellValue = cell.value;

    if (typeof cellValue === 'string') {
      const fieldValue = getMultiRowFieldValue(placeholder.fieldName, expanded);
      const newValue = cellValue.replace(
        placeholder.placeholder,
        formatValue(fieldValue, placeholder.fieldName)
      );
      cell.value = newValue;
    }
  }

  targetRow.commit();
}

/**
 * 試験項番行のプレースホルダーを置換
 *
 * 主なプレースホルダー:
 * - {{testNumber}} → テストメソッド連番
 *
 * @param worksheet ワークシート
 * @param rowNumber 行番号
 * @param placeholders プレースホルダーのリスト
 * @param expanded 展開されたテストメソッド
 */
export function replaceTestNumberPlaceholders(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  placeholders: PlaceholderLocation[],
  expanded: ExpandedTestMethod
): void {
  const targetRow = worksheet.getRow(rowNumber);

  for (const placeholder of placeholders) {
    const cell = targetRow.getCell(placeholder.col);
    const cellValue = cell.value;

    if (typeof cellValue === 'string') {
      const fieldValue = getMultiRowFieldValue(placeholder.fieldName, expanded);
      const newValue = cellValue.replace(
        placeholder.placeholder,
        formatValue(fieldValue, placeholder.fieldName)
      );
      cell.value = newValue;
    }
  }

  targetRow.commit();
}

/**
 * コード行のプレースホルダーを置換
 *
 * 主なプレースホルダー:
 * - {{lineNumber}} → 行連番（1, 2, 3...）
 * - {{codeLine}} → ソースコードのその行
 *
 * @param worksheet ワークシート
 * @param rowNumber 行番号
 * @param placeholders プレースホルダーのリスト
 * @param expanded 展開されたテストメソッド
 * @param lineIndex 行インデックス（0始まり）
 */
export function replaceCodeLinePlaceholders(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  placeholders: PlaceholderLocation[],
  expanded: ExpandedTestMethod,
  lineIndex: number
): void {
  const targetRow = worksheet.getRow(rowNumber);

  for (const placeholder of placeholders) {
    const cell = targetRow.getCell(placeholder.col);
    const cellValue = cell.value;

    if (typeof cellValue === 'string') {
      const fieldValue = getMultiRowFieldValue(placeholder.fieldName, expanded, lineIndex);
      const newValue = cellValue.replace(
        placeholder.placeholder,
        formatValue(fieldValue, placeholder.fieldName)
      );
      cell.value = newValue;
    }
  }

  targetRow.commit();
}

/**
 * マルチ行用フィールド値を取得
 *
 * 既存のgetFieldValue()を拡張:
 * - testNumber
 * - lineNumber
 * - codeLine
 *
 * @param fieldName フィールド名
 * @param expanded 展開されたテストメソッド
 * @param lineIndex 行インデックス（オプション、0始まり）
 * @returns フィールド値
 */
export function getMultiRowFieldValue(
  fieldName: string,
  expanded: ExpandedTestMethod,
  lineIndex?: number
): string | number | string[] | undefined {
  // マルチ行専用フィールド
  if (fieldName === 'testNumber') {
    return expanded.testNumber;
  }

  if (fieldName === 'lineNumber' && lineIndex !== undefined) {
    return lineIndex + 1; // 1始まりに変換
  }

  if (fieldName === 'codeLine' && lineIndex !== undefined) {
    return expanded.codeLines[lineIndex] || '';
  }

  if (fieldName === 'totalLines') {
    return expanded.codeLines.length;
  }

  // 既存のフィールド値を取得
  return getFieldValue(fieldName, expanded.testMethod, expanded.testClass);
}
