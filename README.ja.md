# Spring Test Excel Dump

Spring Boot のユニットテストクラスを解析し、テストメソッドをExcelファイルにエクスポートするCLIツールです。

[English README](./README.md)

## 特徴

- Javaテストファイルの自動パース
- テストメソッドの詳細情報抽出
- Excel形式（.xlsx）での出力
- Excelテンプレート機能（カスタムレイアウト対応）
- マルチ行テンプレートモード（詳細なテストレポート）
- テストメソッド別シート自動生成
- プレースホルダー方式でのデータ挿入
- スタイル保持（フォント、罫線、背景色など）
- 複数ファイルの一括処理
- `npx`で直接実行可能
- globパターン対応

## インストール

```bash
npm install -g spring-test-excel-dump
```

または `npx` で直接実行:

```bash
npx spring-test-excel-dump [options] <files...>
```

## 使い方

### 基本的な使い方

```bash
# 単一ファイル
npx spring-test-excel-dump ./UserServiceTest.java

# 複数ファイル（globパターン）
npx spring-test-excel-dump ./test/**/*Test.java -o output.xlsx

# オプション指定
npx spring-test-excel-dump ./test/**/*Test.java \
  --output report.xlsx \
  --sheet-mode multiple \
  --verbose
```

## オプション

| オプション | エイリアス | 説明 | デフォルト値 |
|-----------|----------|------|------------|
| `--output <path>` | `-o` | 出力Excelファイルパス | `test-dump.xlsx` |
| `--sheet-mode <mode>` | `-s` | シートモード（`single` または `multiple`） | `multiple` |
| `--use-template` | `-t` | Excelテンプレートモードを使用 | `false` |
| `--config <path>` | `-c` | 設定ファイルのパス | - |
| `--template <path>` | | テンプレートファイルのパス（直接指定） | - |
| `--append` | `-a` | 既存ファイルに追記（上書きしない） | `false` |
| `--verbose` | `-v` | 詳細ログ出力を有効化 | `false` |
| `--help` | `-h` | ヘルプを表示 | - |
| `--version` | | バージョンを表示 | - |

### シートモード

- **multiple**: テストクラスごとに1シート作成（推奨）
- **single**: 全テストメソッドを1シートにまとめる

### 追記モード

`--append` オプションを使用すると、既存のExcelファイルに新しいテストメソッドを追記できます。

```bash
# 最初の実行：UserServiceTestを出力
npx spring-test-excel-dump sample/UserServiceTest.java -o report.xlsx

# 2回目の実行：ProductServiceTestを追記
npx spring-test-excel-dump sample/ProductServiceTest.java -o report.xlsx --append

# テンプレートモードでの追記
npx spring-test-excel-dump sample/NewTest.java -o report.xlsx --template ./template.xlsx --append
```

**注意事項**:
- 追記モードでは、既存ファイルのデータを保持したまま新しいデータを最後に追加します
- テンプレートモード・通常モードの両方で使用可能です
- 複数のファイルを処理する場合は、1回のコマンドで全ファイルを指定する方が効率的です

## Excelテンプレート機能

独自のレイアウトでテストレポートを生成できます。

### テンプレート機能の使い方

#### 1. 設定ファイルを使用する方法

プロジェクトルートに `.excel-dump.config.json` を作成:

```json
{
  "template": {
    "enabled": true,
    "filePath": "./templates/test-report-template.xlsx",
    "sheetName": "TestResults",
    "placeholderPattern": "{{([^}]+)}}"
  },
  "output": {
    "preserveTemplateSheets": true
  }
}
```

実行:
```bash
npx spring-test-excel-dump ./test/**/*Test.java --use-template
```

#### 2. コマンドラインで直接指定する方法

```bash
npx spring-test-excel-dump ./test/**/*Test.java --template ./my-template.xlsx
```

### プレースホルダー一覧

テンプレートファイル内で以下のプレースホルダーを使用できます:

| プレースホルダー | 説明 | 例 |
|----------------|------|-----|
| `{{fileName}}` | テストファイル名 | `UserServiceTest.java` |
| `{{packageName}}` | パッケージ名 | `com.example.demo.service` |
| `{{className}}` | クラス名 | `UserServiceTest` |
| `{{methodName}}` | メソッド名 | `testCreateUser` |
| `{{displayName}}` | @DisplayNameの値 | `Should create user` |
| `{{annotations}}` | アノテーション（カンマ区切り） | `@Test, @Tag` |
| `{{sourceCode}}` | ソースコード全体 | `public void test...` |
| `{{lineStart}}` | 開始行番号 | `26` |
| `{{lineEnd}}` | 終了行番号 | `42` |
| `{{lineRange}}` | 行範囲 | `26-42` |
| `{{tags}}` | タグ（カンマ区切り） | `user, creation` |
| `{{classAnnotations}}` | クラスレベルアノテーション | `@SpringBootTest` |

### テンプレートファイルの作成方法

1. Excelファイルを作成
2. ヘッダー行を装飾
3. データ行にプレースホルダーを配置（例: `{{methodName}}`）
4. セルのスタイル（フォント、罫線、背景色など）を設定
5. プレースホルダーを含む行がテンプレート行として自動複製されます

サンプルテンプレートは `./templates/test-report-template.xlsx` を参照してください。

### 設定ファイルオプション

#### template

- `enabled` (boolean): テンプレート機能の有効化
- `filePath` (string): テンプレートファイルのパス（相対パスまたは絶対パス）
- `sheetName` (string, optional): 処理対象のシート名（省略時は最初のシート）
- `dataStartRow` (number, optional): データ開始行（省略時は自動検出）
- `placeholderPattern` (string, optional): プレースホルダーのパターン（正規表現）

#### output

- `preserveTemplateSheets` (boolean, optional): テンプレートファイルの他のシートも保持するか

### 設定ファイルの検索順序

1. プロジェクトルート（カレントディレクトリ）の `.excel-dump.config.json`
2. ホームディレクトリの `.excel-dump.config.json`
3. `--config` オプションで指定されたパス

## Excel出力形式

**注意**: レイアウト、色、背景色などの詳細仕様は確定後に更新されます。

### シングルシートモード

全テストメソッドを1つのシートに出力:

| ファイル名 | クラス名 | メソッド名 | アノテーション | DisplayName | ソースコード全体 | 行範囲 |
|-----------|---------|-----------|--------------|-------------|----------------|--------|
| Test1.java | TestClass1 | testMethod1 | @Test | Test case 1 | [完全なコード] | 10-25 |
| Test1.java | TestClass1 | testMethod2 | @Test, @Tag | Test case 2 | [完全なコード] | 27-45 |

### マルチプルシートモード

テストクラスごとに1シート:

| No | メソッド名 | アノテーション | DisplayName | ソースコード全体 | 行範囲 |
|----|-----------|--------------|-------------|----------------|--------|
| 1 | testMethod1 | @Test | Test case 1 | [完全なコード] | 10-25 |
| 2 | testMethod2 | @Test, @Tag | Test case 2 | [完全なコード] | 27-45 |

## 対応するアノテーション

- `@Test` - 基本テストメソッド
- `@DisplayName` - テスト表示名
- `@Tag` - テストタグ
- `@ParameterizedTest` - パラメータ化テスト
- `@RepeatedTest` - 繰り返しテスト
- `@Disabled` - 無効化されたテスト
- `@BeforeEach` / `@AfterEach` - セットアップ/クリーンアップ
- `@BeforeAll` / `@AfterAll` - クラスレベルセットアップ/クリーンアップ

## 必要な環境

- Node.js >= 18.0.0

## 開発

```bash
# 依存関係のインストール
npm install

# ビルド
npm run build

# 開発モードで実行
npm run dev

# リント
npm run lint

# フォーマット
npm run format
```

## ライセンス

MIT
