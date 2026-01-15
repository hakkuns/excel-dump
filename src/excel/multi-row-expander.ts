import type { TestMethod, TestClass } from '../types/index.js';
import type { ExpandedTestMethod } from '../types/multi-row-template.js';

/**
 * テストメソッドをマルチ行形式に展開
 * @param testMethods テストメソッドとクラスのペア配列
 * @returns 展開されたテストメソッド配列
 */
export function expandTestMethods(
  testMethods: Array<{ testMethod: TestMethod; testClass: TestClass }>
): ExpandedTestMethod[] {
  return testMethods.map((item, index) => ({
    testMethod: item.testMethod,
    testClass: item.testClass,
    testNumber: index + 1,
    codeLines: splitSourceCode(item.testMethod.sourceCode),
  }));
}

/**
 * ソースコードを行ごとに分割
 * @param sourceCode ソースコード全体
 * @returns 各行の配列（左詰め済み）
 */
export function splitSourceCode(sourceCode: string): string[] {
  const lines = sourceCode.split('\n');

  // 最小インデントを検出（空行を除く）
  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim().length > 0) {
      const indent = line.length - line.trimStart().length;
      minIndent = Math.min(minIndent, indent);
    }
  }

  // 最小インデントが見つからない場合はそのまま返す
  if (minIndent === Infinity) {
    return lines;
  }

  // 各行から最小インデントを削除して左詰め
  return lines.map(line => {
    if (line.trim().length === 0) {
      return ''; // 空行はそのまま
    }
    return line.substring(minIndent);
  });
}
