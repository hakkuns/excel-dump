import { Command } from 'commander';
import * as path from 'path';
import type { CliOptions, AppConfig } from './types/index.js';
import { extractTestMethods } from './parser/test-extractor.js';
import { writeToExcel } from './excel/excel-writer.js';
import { processWithTemplate } from './excel/template-processor.js';
import { loadConfig } from './config/config-loader.js';
import { resolveFiles, validateOutputPath } from './utils/file-handler.js';
import * as logger from './utils/logger.js';

const program = new Command();

program
  .name('spring-test-dump')
  .description('Export Spring Boot test methods to Excel file')
  .version('1.0.0')
  .argument('<files...>', 'Java test files to process (supports glob patterns)')
  .option('-o, --output <path>', 'Output Excel file path', 'test-dump.xlsx')
  .option('-s, --sheet-mode <mode>', 'Sheet mode (single|multiple)', 'multiple')
  .option('-v, --verbose', 'Enable verbose logging', false)
  .option('-t, --use-template', 'Use Excel template mode', false)
  .option('-c, --config <path>', 'Config file path')
  .option('--template <path>', 'Template Excel file path (overrides config)')
  .option('-a, --append', 'Append to existing file instead of overwriting', false)
  .action(async (files: string[], options: Partial<CliOptions>) => {
    // オプションのデフォルト値を設定
    const cliOptions: CliOptions = {
      output: options.output || 'test-dump.xlsx',
      sheetMode: (options.sheetMode as 'single' | 'multiple') || 'multiple',
      verbose: options.verbose || false,
      useTemplate: options.useTemplate || false,
      config: options.config,
      template: options.template,
      append: options.append || false,
    };

    // 詳細モードを設定
    logger.setVerbose(cliOptions.verbose);

    // シートモードの妥当性チェック
    if (cliOptions.sheetMode !== 'single' && cliOptions.sheetMode !== 'multiple') {
      logger.error(`Invalid sheet mode: ${cliOptions.sheetMode}. Must be 'single' or 'multiple'.`);
      process.exit(1);
    }

    // 出力パスの妥当性チェック
    if (!validateOutputPath(cliOptions.output)) {
      logger.error(`Invalid output path: ${cliOptions.output}. Must end with .xlsx`);
      process.exit(1);
    }

    logger.info('Spring Boot Test to Excel Dump');
    logger.verbose(`Sheet mode: ${cliOptions.sheetMode}`);
    logger.verbose(`Output: ${cliOptions.output}`);

    try {
      // ファイルリストを解決
      logger.verbose('Resolving file patterns...');
      const resolvedFiles = await resolveFiles(files);

      if (resolvedFiles.length === 0) {
        logger.warn('No Java files found matching the provided patterns.');
        process.exit(0);
      }

      logger.info(`Found ${resolvedFiles.length} Java file(s)`);

      // 各ファイルを処理
      const testClasses = [];
      let failedFiles = 0;
      let totalMethods = 0;

      for (const filePath of resolvedFiles) {
        logger.verbose(`Processing: ${filePath}`);

        try {
          const testClass = extractTestMethods(filePath);

          if (testClass) {
            if (testClass.methods.length === 0) {
              logger.warn(`No test methods found in: ${path.basename(filePath)}`);
            } else {
              testClasses.push(testClass);
              totalMethods += testClass.methods.length;
              logger.verbose(`  Found ${testClass.methods.length} test method(s)`);
            }
          } else {
            logger.warn(`Failed to parse: ${path.basename(filePath)}`);
            failedFiles++;
          }
        } catch (error) {
          logger.error(`Error processing ${path.basename(filePath)}:`, error as Error);
          failedFiles++;
        }
      }

      // Excelファイルに書き込み
      if (testClasses.length === 0) {
        logger.warn('No test classes with methods to export.');
        process.exit(0);
      }

      // テンプレートモードの判定と設定読み込み
      let config: AppConfig | null = null;
      let useTemplateMode = cliOptions.useTemplate;

      if (cliOptions.useTemplate || cliOptions.config || cliOptions.template) {
        // 設定ファイルを読み込み
        config = loadConfig(cliOptions.config);

        // --template オプションで直接指定された場合
        if (cliOptions.template) {
          if (!config) {
            config = { template: { enabled: true, filePath: '' }, output: {} };
          }
          if (!config.template) {
            config.template = { enabled: true, filePath: '' };
          }
          config.template.enabled = true;
          config.template.filePath = path.resolve(cliOptions.template);
        }

        // テンプレートモードが有効か確認
        if (config?.template?.enabled) {
          useTemplateMode = true;
        }
      }

      logger.info('Writing to Excel file...');

      if (useTemplateMode && config?.template?.enabled) {
        // テンプレートモード
        logger.verbose('Using template mode');
        if (cliOptions.append) {
          logger.verbose('Append mode enabled');
        }
        await processWithTemplate(testClasses, config, cliOptions.output, cliOptions.append);
      } else {
        // 通常モード
        logger.verbose('Using standard mode');
        if (cliOptions.append) {
          logger.verbose('Append mode enabled');
        }
        await writeToExcel(testClasses, cliOptions.output, cliOptions.sheetMode, cliOptions.append);
      }

      // サマリーを表示
      logger.success(`Excel file created: ${cliOptions.output}`);
      logger.printSummary(resolvedFiles.length, totalMethods, failedFiles);
    } catch (error) {
      logger.error('Fatal error occurred:', error as Error);
      process.exit(1);
    }
  });

program.parse();
