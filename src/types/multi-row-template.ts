import type { TestMethod, TestClass, TemplateRowInfo } from './index.js';

/**
 * マルチ行テンプレートモードの行タイプ
 */
export type TemplateRowType = 'header' | 'test-number' | 'code-line';

/**
 * マルチ行テンプレート設定
 */
export interface MultiRowTemplateConfig {
  /** モードを有効化 */
  enabled: boolean;
  /** ヘッダー行の行番号（テンプレート内） */
  headerRowNumber: number;
  /** 試験項番行の行番号 */
  testNumberRowNumber: number;
  /** コード行テンプレートの開始行番号 */
  codeLineStartRow: number;
  /** コード行テンプレートの終了行番号 */
  codeLineEndRow: number;
  /** ブロック間の空行数 */
  spacingRows?: number;
}

/**
 * 展開されたテストメソッド
 */
export interface ExpandedTestMethod {
  /** 元のTestMethod */
  testMethod: TestMethod;
  /** 元のTestClass */
  testClass: TestClass;
  /** テストメソッドの連番（1, 2, 3...） */
  testNumber: number;
  /** ソースコードの各行 */
  codeLines: string[];
}

/**
 * テンプレート行グループ情報
 */
export interface TemplateRowGroup {
  /** 行タイプ */
  type: TemplateRowType;
  /** 行番号（テンプレート内） */
  rowNumber: number;
  /** 行情報 */
  rowInfo: TemplateRowInfo;
}
