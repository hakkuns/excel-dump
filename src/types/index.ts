/**
 * テストメソッドの情報を表す型
 */
export interface TestMethod {
  /** テストクラス名 */
  className: string;
  /** テストメソッド名 */
  methodName: string;
  /** アノテーション一覧 (@Test, @DisplayName等) */
  annotations: string[];
  /** メソッドのソースコード全体 */
  sourceCode: string;
  /** 開始行番号 */
  lineStart: number;
  /** 終了行番号 */
  lineEnd: number;
  /** @DisplayNameの値 */
  displayName?: string;
  /** @Tagの値 */
  tags?: string[];
}

/**
 * テストクラスの情報を表す型
 */
export interface TestClass {
  /** ファイル名 */
  fileName: string;
  /** パッケージ名 */
  packageName: string;
  /** クラス名 */
  className: string;
  /** クラスレベルのアノテーション */
  classAnnotations: string[];
  /** テストメソッド一覧 */
  methods: TestMethod[];
}

/**
 * CLIオプションの型
 */
export interface CliOptions {
  /** 出力ファイルパス */
  output: string;
  /** シートモード (single: 全テストを1シート, multiple: 1クラス1シート) */
  sheetMode: 'single' | 'multiple';
  /** 詳細ログ出力 */
  verbose: boolean;
  /** テンプレートモードを使用 */
  useTemplate?: boolean;
  /** 設定ファイルのパス */
  config?: string;
  /** テンプレートファイルのパス（直接指定） */
  template?: string;
  /** 既存ファイルに追記 */
  append?: boolean;
}

/**
 * パース結果の型
 */
export interface ParseResult {
  /** パースされたテストクラス */
  testClass: TestClass | null;
  /** エラー情報 */
  error?: Error;
}

/**
 * テンプレート設定の型
 */
export interface TemplateConfig {
  /** テンプレート機能を有効化 */
  enabled: boolean;
  /** テンプレートExcelファイルのパス */
  filePath: string;
  /** 処理対象のシート名 (省略時は最初のシート) */
  sheetName?: string;
  /** データ開始行 (省略時は自動検出) */
  dataStartRow?: number;
  /** プレースホルダーのパターン (正規表現) */
  placeholderPattern?: string;
  /** マルチ行モードを使用 */
  multiRowMode?: boolean;
  /** マルチ行設定（自動検出時はundefined） */
  multiRowConfig?: import('./multi-row-template.js').MultiRowTemplateConfig;
}

/**
 * 出力設定の型
 */
export interface OutputConfig {
  /** テンプレートの他のシートも保持するか */
  preserveTemplateSheets?: boolean;
}

/**
 * アプリケーション設定の型
 */
export interface AppConfig {
  /** テンプレート設定 */
  template?: TemplateConfig;
  /** 出力設定 */
  output?: OutputConfig;
}

/**
 * プレースホルダー位置情報
 */
export interface PlaceholderLocation {
  /** 行番号 */
  row: number;
  /** 列番号 */
  col: number;
  /** プレースホルダー全体 (例: "{{methodName}}") */
  placeholder: string;
  /** フィールド名 (例: "methodName") */
  fieldName: string;
}

/**
 * テンプレート行情報
 */
export interface TemplateRowInfo {
  /** 行番号 */
  rowNumber: number;
  /** その行に含まれるプレースホルダー */
  placeholders: PlaceholderLocation[];
  /** 行スタイル */
  styles: any;
  /** セルスタイル */
  cellStyles: any[];
}
