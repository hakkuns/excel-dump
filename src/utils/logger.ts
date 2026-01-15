import chalk from 'chalk';

let isVerbose = false;

/**
 * 詳細モードを設定
 */
export function setVerbose(verbose: boolean): void {
  isVerbose = verbose;
}

/**
 * 情報ログ
 */
export function info(message: string): void {
  console.log(chalk.blue('ℹ'), message);
}

/**
 * 成功ログ
 */
export function success(message: string): void {
  console.log(chalk.green('✔'), message);
}

/**
 * 警告ログ
 */
export function warn(message: string): void {
  console.log(chalk.yellow('⚠'), message);
}

/**
 * エラーログ
 */
export function error(message: string, err?: Error): void {
  console.error(chalk.red('✖'), message);
  if (err && isVerbose) {
    console.error(chalk.red(err.stack || err.message));
  }
}

/**
 * 詳細ログ（verboseモード時のみ）
 */
export function verbose(message: string): void {
  if (isVerbose) {
    console.log(chalk.gray('  ›'), message);
  }
}

/**
 * 処理サマリーを表示
 */
export function printSummary(totalFiles: number, totalMethods: number, failedFiles: number): void {
  console.log('');
  console.log(chalk.bold('Summary:'));
  console.log(`  Total files processed: ${chalk.cyan(totalFiles.toString())}`);
  console.log(`  Total test methods found: ${chalk.cyan(totalMethods.toString())}`);

  if (failedFiles > 0) {
    console.log(`  Failed files: ${chalk.red(failedFiles.toString())}`);
  } else {
    console.log(`  Failed files: ${chalk.green('0')}`);
  }
}
