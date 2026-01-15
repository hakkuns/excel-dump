import type { TestMethod } from '../types/index.js';

/**
 * テストメソッドからテスト対象メソッド名を抽出
 * @param testMethod テストメソッド
 * @returns テスト対象メソッド名（検出できない場合はundefined）
 */
export function extractTargetMethod(testMethod: TestMethod): string | undefined {
  const sourceCode = testMethod.sourceCode;

  // メソッド呼び出しパターンを検出: service.methodName(...) や repository.save(...) など
  // パターン: オブジェクト.メソッド名(
  const methodCallPattern = /\w+\.([\w]+)\s*\(/g;
  const matches = Array.from(sourceCode.matchAll(methodCallPattern));

  if (matches.length === 0) {
    return undefined;
  }

  // 呼び出されたメソッド名のリスト
  const calledMethods = matches.map(match => match[1]);

  // テストでよく使われるアサーションやセットアップメソッドを除外
  const excludedMethods = new Set([
    // JUnit/AssertJ
    'assertEquals', 'assertNotNull', 'assertTrue', 'assertFalse', 'assertThrows',
    'assertNotEquals', 'assertNull', 'assertThat', 'isEqualTo', 'isNotNull',
    'isTrue', 'isFalse', 'isInstanceOf', 'contains', 'hasSize',
    // Mockito
    'when', 'thenReturn', 'verify', 'times', 'mock', 'spy', 'doReturn',
    'doThrow', 'doAnswer', 'doNothing', 'any', 'anyString', 'anyInt',
    // セットアップ
    'setUp', 'tearDown', 'initialize', 'cleanup', 'reset',
    // ゲッター
    'get', 'getId', 'getName', 'getUsername', 'getEmail', 'getValue',
    'getSize', 'getLength', 'getCount', 'getStatus',
  ]);

  // 除外リストに該当しないメソッドを抽出
  const targetMethods = calledMethods.filter(method => !excludedMethods.has(method));

  if (targetMethods.length === 0) {
    return undefined;
  }

  // 最初に見つかったテスト対象メソッドを返す
  return targetMethods[0];
}

/**
 * テストメソッドのリストをテスト対象メソッドごとにグループ化
 * @param testMethods テストメソッドの配列
 * @returns テスト対象メソッドごとにグループ化されたマップ
 */
export function groupByTargetMethod(
  testMethods: TestMethod[]
): Map<string, TestMethod[]> {
  const grouped = new Map<string, TestMethod[]>();

  for (const testMethod of testMethods) {
    const targetMethod = extractTargetMethod(testMethod);
    const key = targetMethod || 'unknown';

    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(testMethod);
  }

  return grouped;
}
