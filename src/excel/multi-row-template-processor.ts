import type ExcelJS from 'exceljs';
import type {
  ExpandedTestMethod,
  MultiRowTemplateConfig,
  TemplateRowGroup,
} from '../types/multi-row-template.js';
import { copyRowStyles, copyCellStyles } from './template-row-replicator.js';
import {
  replaceHeaderPlaceholders,
  replaceTestNumberPlaceholders,
  replaceCodeLinePlaceholders,
} from './multi-row-placeholder-replacer.js';

/**
 * マルチ行テンプレートで処理
 * @param worksheet ワークシート
 * @param expandedMethods 展開済みテストメソッド
 * @param config マルチ行テンプレート設定
 * @param rowGroups テンプレート行グループ
 * @param insertPosition 挿入開始位置
 */
export function processMultiRowTemplate(
  worksheet: ExcelJS.Worksheet,
  expandedMethods: ExpandedTestMethod[],
  config: MultiRowTemplateConfig,
  rowGroups: TemplateRowGroup[],
  insertPosition: number
): void {
  let currentRow = insertPosition;

  for (const expanded of expandedMethods) {
    currentRow += generateMethodBlock(worksheet, expanded, rowGroups, currentRow, config);
  }
}

/**
 * 単一テストメソッドのブロックを生成
 *
 * 生成される行:
 * 1. ヘッダー行（1行）
 * 2. 試験項番行（1行）
 * 3. コード行（N行、sourceCodeの行数分）
 * 4. オプション: 空行
 *
 * @param worksheet ワークシート
 * @param expanded 展開されたテストメソッド
 * @param rowGroups テンプレート行グループ
 * @param startRowNumber 開始行番号
 * @param config マルチ行テンプレート設定
 * @returns 生成した行数
 */
export function generateMethodBlock(
  worksheet: ExcelJS.Worksheet,
  expanded: ExpandedTestMethod,
  rowGroups: TemplateRowGroup[],
  startRowNumber: number,
  config: MultiRowTemplateConfig
): number {
  const headerGroup = rowGroups.find(g => g.type === 'header')!;
  const testNumberGroup = rowGroups.find(g => g.type === 'test-number')!;
  const codeLineGroup = rowGroups.find(g => g.type === 'code-line')!;

  let currentRow = startRowNumber;

  // 1. ヘッダー行を生成
  worksheet.spliceRows(currentRow, 0, []);
  const headerRow = worksheet.getRow(currentRow);
  copyRowStyles(headerRow, headerGroup.rowInfo);
  copyCellStyles(headerRow, headerGroup.rowInfo);
  replaceHeaderPlaceholders(
    worksheet,
    currentRow,
    headerGroup.rowInfo.placeholders,
    expanded
  );
  currentRow++;

  // 2. 試験項番行を生成
  worksheet.spliceRows(currentRow, 0, []);
  const testNumberRow = worksheet.getRow(currentRow);
  copyRowStyles(testNumberRow, testNumberGroup.rowInfo);
  copyCellStyles(testNumberRow, testNumberGroup.rowInfo);
  replaceTestNumberPlaceholders(
    worksheet,
    currentRow,
    testNumberGroup.rowInfo.placeholders,
    expanded
  );
  currentRow++;

  // 3. コード行を生成（ソースコードの行数分）
  for (let lineIndex = 0; lineIndex < expanded.codeLines.length; lineIndex++) {
    worksheet.spliceRows(currentRow, 0, []);
    const codeRow = worksheet.getRow(currentRow);
    copyRowStyles(codeRow, codeLineGroup.rowInfo);
    copyCellStyles(codeRow, codeLineGroup.rowInfo);
    replaceCodeLinePlaceholders(
      worksheet,
      currentRow,
      codeLineGroup.rowInfo.placeholders,
      expanded,
      lineIndex
    );
    currentRow++;
  }

  // 4. オプション: 空行を挿入
  const spacingRows = config.spacingRows || 0;
  for (let i = 0; i < spacingRows; i++) {
    worksheet.spliceRows(currentRow, 0, []);
    currentRow++;
  }

  // 生成した行数を返す
  return currentRow - startRowNumber;
}
