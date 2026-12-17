import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

mkdirSync('artifacts', { recursive: true });
for (const name of readdirSync('packages')) {
  const root = 'packages/' + name;
  for (const common of [false, true]) {
    const outDir = root + '/dist' + (common ? '/cjs' : '');
    const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config;
    config.include = [root + '/src'];
    if (common) config.exclude = [root + '/src/webgpu.ts',root+'/src/fabric.ts'];
    else config.compilerOptions.moduleResolution = 'Bundler';
    const { options, fileNames } = ts.parseJsonConfigFileContent(
      config,
      ts.sys,
      '.',
      {
        outDir,
        rootDir: root + '/src',
        module: common ? ts.ModuleKind.CommonJS : ts.ModuleKind.ESNext,
        declaration: !common,
        noEmitOnError: true,
      },
    );
    const program = ts.createProgram(fileNames, options);
    const result = program.emit();
    if (result.emitSkipped)
      throw Error(
        ts.formatDiagnostics(result.diagnostics, {
          getCanonicalFileName: (x) => x,
          getCurrentDirectory: process.cwd,
          getNewLine: () => String.fromCharCode(10),
        }),
      );
    if (common)
      writeFileSync(
        outDir + '/package.json',
        JSON.stringify({ type: 'commonjs' }),
      );
  }
}
