import type ExcelJS from 'exceljs';
import type { TemplateRowInfo } from '../types/index.js';

/**
 * テンプレート行を複製
 * @param worksheet ワークシート
 * @param templateRowInfo テンプレート行情報
 * @param count 複製する数
 * @returns 生成された行番号のリスト
 */
export function replicateTemplateRow(
  worksheet: ExcelJS.Worksheet,
  templateRowInfo: TemplateRowInfo,
  count: number
): number[] {
  const generatedRows: number[] = [];
  const templateRowNumber = templateRowInfo.rowNumber;

  // テンプレート行の下から挿入していく
  for (let i = 0; i < count; i++) {
    const newRowNumber = templateRowNumber + i + 1;

    // 新しい行を挿入
    worksheet.spliceRows(newRowNumber, 0, []);
    const newRow = worksheet.getRow(newRowNumber);

    // スタイルをコピー
    copyRowStyles(newRow, templateRowInfo);
    copyCellStyles(newRow, templateRowInfo);

    generatedRows.push(newRowNumber);
  }

  return generatedRows;
}

/**
 * 行スタイルをコピー
 * @param targetRow 対象行
 * @param templateRowInfo テンプレート行情報
 */
export function copyRowStyles(
  targetRow: ExcelJS.Row,
  templateRowInfo: TemplateRowInfo
): void {
  const styles = templateRowInfo.styles;

  if (styles.height !== undefined) {
    targetRow.height = styles.height;
  }

  if (styles.font) {
    targetRow.font = { ...styles.font };
  }

  if (styles.alignment) {
    targetRow.alignment = { ...styles.alignment };
  }

  if (styles.border) {
    targetRow.border = { ...styles.border };
  }

  if (styles.fill) {
    targetRow.fill = { ...styles.fill };
  }

  if (styles.outlineLevel !== undefined) {
    targetRow.outlineLevel = styles.outlineLevel;
  }

  targetRow.commit();
}

/**
 * セルスタイルをコピー
 * @param targetRow 対象行
 * @param templateRowInfo テンプレート行情報
 */
export function copyCellStyles(
  targetRow: ExcelJS.Row,
  templateRowInfo: TemplateRowInfo
): void {
  for (const cellStyle of templateRowInfo.cellStyles) {
    const targetCell = targetRow.getCell(cellStyle.colNumber);

    // 初期値をセット（プレースホルダーはこの後で置換される）
    if (cellStyle.value !== undefined && cellStyle.value !== null) {
      targetCell.value = cellStyle.value;
    }

    if (cellStyle.font) {
      targetCell.font = { ...cellStyle.font };
    }

    if (cellStyle.alignment) {
      targetCell.alignment = { ...cellStyle.alignment };
    }

    if (cellStyle.border) {
      targetCell.border = { ...cellStyle.border };
    }

    if (cellStyle.fill) {
      targetCell.fill = { ...cellStyle.fill };
    }

    if (cellStyle.numFmt) {
      targetCell.numFmt = cellStyle.numFmt;
    }
  }

  targetRow.commit();
}
