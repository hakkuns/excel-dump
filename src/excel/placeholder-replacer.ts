import type ExcelJS from 'exceljs';
import type { PlaceholderLocation, TestMethod, TestClass } from '../types/index.js';

/**
 * プレースホルダーを置換
 * @param worksheet ワークシート
 * @param row 行番号
 * @param placeholders その行のプレースホルダーリスト
 * @param testMethod テストメソッドデータ
 * @param testClass テストクラスデータ
 */
export function replacePlaceholders(
  worksheet: ExcelJS.Worksheet,
  row: number,
  placeholders: PlaceholderLocation[],
  testMethod: TestMethod,
  testClass: TestClass
): void {
  const targetRow = worksheet.getRow(row);

  // 各プレースホルダーを置換
  for (const placeholder of placeholders) {
    const cell = targetRow.getCell(placeholder.col);
    const cellValue = cell.value;

    if (typeof cellValue === 'string') {
      // フィールド値を取得
      const fieldValue = getFieldValue(placeholder.fieldName, testMethod, testClass);

      // プレースホルダーを値で置換
      const newValue = cellValue.replace(placeholder.placeholder, formatValue(fieldValue, placeholder.fieldName));

      cell.value = newValue;
    }
  }

  targetRow.commit();
}

/**
 * フィールド値を取得
 * @param fieldName フィールド名
 * @param testMethod テストメソッドデータ
 * @param testClass テストクラスデータ
 * @returns フィールド値
 */
export function getFieldValue(
  fieldName: string,
  testMethod: TestMethod,
  testClass: TestClass
): string | number | string[] | undefined {
  // 計算フィールド
  if (fieldName === 'lineRange') {
    return `${testMethod.lineStart}-${testMethod.lineEnd}`;
  }

  // TestMethodのフィールド
  if (fieldName in testMethod) {
    return (testMethod as any)[fieldName];
  }

  // TestClassのフィールド
  if (fieldName in testClass) {
    return (testClass as any)[fieldName];
  }

  return undefined;
}

/**
 * 値をフォーマット
 * @param value 値
 * @param fieldName フィールド名
 * @returns フォーマットされた文字列
 */
export function formatValue(value: any, fieldName: string): string {
  if (value === undefined || value === null) {
    return '';
  }

  // 配列の場合はカンマ区切りに変換
  if (Array.isArray(value)) {
    return value.join(', ');
  }

  // 数値または文字列の場合はそのまま文字列化
  return String(value);
}
