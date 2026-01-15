import type ExcelJS from 'exceljs';
import type { PlaceholderLocation, TemplateRowInfo } from '../types/index.js';
import { DEFAULT_PLACEHOLDER_PATTERN } from '../config/default-config.js';

/**
 * プレースホルダーを検出
 * @param worksheet ワークシート
 * @param pattern プレースホルダーパターン（正規表現）
 * @returns プレースホルダー位置情報のリスト
 */
export function scanPlaceholders(
  worksheet: ExcelJS.Worksheet,
  pattern: RegExp = DEFAULT_PLACEHOLDER_PATTERN
): PlaceholderLocation[] {
  const placeholders: PlaceholderLocation[] = [];

  // 全セルをスキャン
  worksheet.eachRow((row, rowNumber) => {
    row.eachCell((cell, colNumber) => {
      const cellValue = cell.value;

      // セルの値が文字列の場合のみ処理
      if (typeof cellValue === 'string') {
        const matches = Array.from(cellValue.matchAll(pattern));

        for (const match of matches) {
          if (match[1]) {
            placeholders.push({
              row: rowNumber,
              col: colNumber,
              placeholder: match[0], // 例: "{{methodName}}"
              fieldName: match[1].trim(), // 例: "methodName"
            });
          }
        }
      }
    });
  });

  return placeholders;
}

/**
 * テンプレート行を特定
 * @param placeholders プレースホルダーのリスト
 * @returns テンプレート行番号、または null
 */
export function findTemplateRow(placeholders: PlaceholderLocation[]): number | null {
  if (placeholders.length === 0) {
    return null;
  }

  // キープレースホルダー（これらのいずれかが含まれる行をテンプレート行とする）
  const keyPlaceholders = ['className', 'methodName', 'sourceCode'];

  // 各行に含まれるプレースホルダーを集計
  const rowPlaceholders = new Map<number, string[]>();

  for (const placeholder of placeholders) {
    if (!rowPlaceholders.has(placeholder.row)) {
      rowPlaceholders.set(placeholder.row, []);
    }
    rowPlaceholders.get(placeholder.row)!.push(placeholder.fieldName);
  }

  // キープレースホルダーを含む行を検索
  for (const [rowNumber, fieldNames] of rowPlaceholders.entries()) {
    const hasKeyPlaceholder = fieldNames.some(fieldName =>
      keyPlaceholders.includes(fieldName)
    );

    if (hasKeyPlaceholder) {
      return rowNumber;
    }
  }

  // キープレースホルダーがない場合は、最初のプレースホルダーを含む行を返す
  return placeholders[0].row;
}

/**
 * テンプレート行の情報を取得
 * @param worksheet ワークシート
 * @param rowNumber 行番号
 * @param placeholders プレースホルダーのリスト
 * @returns テンプレート行情報
 */
export function getTemplateRowInfo(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  placeholders: PlaceholderLocation[]
): TemplateRowInfo {
  const row = worksheet.getRow(rowNumber);

  // この行に含まれるプレースホルダーを抽出
  const rowPlaceholders = placeholders.filter(p => p.row === rowNumber);

  // 行スタイルを取得
  const styles = {
    height: row.height,
    font: row.font,
    alignment: row.alignment,
    border: row.border,
    fill: row.fill,
    outlineLevel: row.outlineLevel,
  };

  // セルスタイルを取得
  const cellStyles: any[] = [];
  row.eachCell((cell, colNumber) => {
    cellStyles.push({
      colNumber,
      value: cell.value,
      font: cell.font,
      alignment: cell.alignment,
      border: cell.border,
      fill: cell.fill,
      numFmt: cell.numFmt,
      style: cell.style,
    });
  });

  return {
    rowNumber,
    placeholders: rowPlaceholders,
    styles,
    cellStyles,
  };
}
