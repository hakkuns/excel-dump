import type ExcelJS from 'exceljs';
import type { PlaceholderLocation } from '../types/index.js';
import type { MultiRowTemplateConfig, TemplateRowGroup } from '../types/multi-row-template.js';
import { getTemplateRowInfo } from './template-cell-scanner.js';

/**
 * マルチ行テンプレートを検出
 *
 * 検出ロジック:
 * 1. {{testNumber}} を含む行を検索 → 試験項番行
 * 2. {{lineNumber}} または {{codeLine}} を含む行 → コード行テンプレート
 * 3. 試験項番行の直前の行 → ヘッダー行
 *
 * @param worksheet ワークシート
 * @param placeholders プレースホルダーのリスト
 * @returns マルチ行テンプレート設定、または null
 */
export function detectMultiRowTemplate(
  worksheet: ExcelJS.Worksheet,
  placeholders: PlaceholderLocation[]
): MultiRowTemplateConfig | null {
  // testNumberを含む行を検索
  const testNumberRow = placeholders.find(p => p.fieldName === 'testNumber')?.row;
  if (!testNumberRow) {
    return null;
  }

  // lineNumber または codeLine を含む行を検索
  const codeLineRow = placeholders.find(
    p => p.fieldName === 'lineNumber' || p.fieldName === 'codeLine'
  )?.row;
  if (!codeLineRow) {
    return null;
  }

  // ヘッダー行は試験項番行の直前の行と推定
  const headerRow = testNumberRow - 1;

  // 検証: ヘッダー行 < 試験項番行 < コード行
  if (headerRow < 1 || headerRow >= testNumberRow || testNumberRow >= codeLineRow) {
    return null;
  }

  return {
    enabled: true,
    headerRowNumber: headerRow,
    testNumberRowNumber: testNumberRow,
    codeLineStartRow: codeLineRow,
    codeLineEndRow: codeLineRow,
    spacingRows: 0,
  };
}

/**
 * テンプレート行グループを取得
 * @param worksheet ワークシート
 * @param config マルチ行テンプレート設定
 * @param placeholders プレースホルダーのリスト
 * @returns テンプレート行グループ
 */
export function getTemplateRowGroups(
  worksheet: ExcelJS.Worksheet,
  config: MultiRowTemplateConfig,
  placeholders: PlaceholderLocation[]
): TemplateRowGroup[] {
  const groups: TemplateRowGroup[] = [];

  // ヘッダー行
  groups.push({
    type: 'header',
    rowNumber: config.headerRowNumber,
    rowInfo: getTemplateRowInfo(worksheet, config.headerRowNumber, placeholders),
  });

  // 試験項番行
  groups.push({
    type: 'test-number',
    rowNumber: config.testNumberRowNumber,
    rowInfo: getTemplateRowInfo(worksheet, config.testNumberRowNumber, placeholders),
  });

  // コード行テンプレート
  groups.push({
    type: 'code-line',
    rowNumber: config.codeLineStartRow,
    rowInfo: getTemplateRowInfo(worksheet, config.codeLineStartRow, placeholders),
  });

  return groups;
}
