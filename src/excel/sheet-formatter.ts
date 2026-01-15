import type { Worksheet, Column } from 'exceljs';

/**
 * シートのヘッダー行をフォーマット
 */
export function formatHeaderRow(worksheet: Worksheet, headerRow: number = 1): void {
  const row = worksheet.getRow(headerRow);

  // 基本的なスタイル設定（詳細な色やデザインは後で仕様確定後に追加）
  row.font = {
    bold: true,
  };

  row.commit();
}

/**
 * 列幅を設定
 */
export function setColumnWidths(worksheet: Worksheet): void {
  const columns: Partial<Column>[] = [
    { key: 'fileName', width: 20 },       // ファイル名
    { key: 'className', width: 25 },      // クラス名
    { key: 'methodName', width: 30 },     // メソッド名
    { key: 'annotations', width: 30 },    // アノテーション
    { key: 'displayName', width: 35 },    // DisplayName
    { key: 'sourceCode', width: 80 },     // ソースコード
    { key: 'lineRange', width: 15 },      // 行範囲
  ];

  worksheet.columns = columns;
}

/**
 * ソースコードセルの折り返し設定
 */
export function formatSourceCodeCells(worksheet: Worksheet, startRow: number = 2): void {
  // ソースコードの列（F列、インデックス6）
  const sourceCodeColumn = 6;

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber >= startRow) {
      const cell = row.getCell(sourceCodeColumn);
      cell.alignment = {
        wrapText: true,
        vertical: 'top',
      };
    }
  });
}

/**
 * ヘッダー行をフリーズ
 */
export function freezeHeaderRow(worksheet: Worksheet): void {
  worksheet.views = [
    {
      state: 'frozen',
      xSplit: 0,
      ySplit: 1, // 最初の1行を固定
    },
  ];
}

/**
 * シート全体をフォーマット（ヘッダー、列幅、セルスタイル）
 */
export function formatSheet(worksheet: Worksheet): void {
  formatHeaderRow(worksheet);
  setColumnWidths(worksheet);
  formatSourceCodeCells(worksheet);
  freezeHeaderRow(worksheet);
}
