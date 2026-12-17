import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

mkdirSync('artifacts', { recursive: true });
for (const name of readdirSync('packages')) {
  const root = 'packages/' + name;
  rmSync(root + '/dist', { recursive: true, force: true });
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

// Profiles are type-checked here against tsconfig.profile.json. They are also
// shipped as JavaScript: Vite's dependency scan cannot read enums or other
// TypeScript exports from a package.
const profileConfig = ts.readConfigFile('tsconfig.profile.json', ts.sys.readFile);
if (profileConfig.error) throw Error(ts.flattenDiagnosticMessageText(profileConfig.error.messageText, '\n'));
const profileProject = ts.parseJsonConfigFileContent(profileConfig.config, ts.sys, '.');
const profileDiagnostics = ts.getPreEmitDiagnostics(
  ts.createProgram(profileProject.fileNames, profileProject.options),
);
if (profileDiagnostics.length)
  throw Error(
    ts.formatDiagnostics(profileDiagnostics, {
      getCanonicalFileName: (x) => x,
      getCurrentDirectory: process.cwd,
      getNewLine: () => String.fromCharCode(10),
    }),
  );

const profiles = 'packages/viewer-react/profiles';
for (const entry of readdirSync(profiles, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2021,
    },
  });
  const code = outputText.replace(
    /((?:from|import)\s*\(?\s*['"])(\.[^'"]+)(['"])/g,
    (_, start, specifier, end) => {
      const source = join(dirname(file), specifier);
      if (!existsSync(source + '.ts') && !existsSync(source + '.tsx'))
        throw Error('Unresolved profile import ' + specifier + ' in ' + file);
      return start + specifier + '.js' + end;
    },
  );
  const out = file
    .replace('profiles', join('dist', 'profiles'))
    .replace(/\.tsx?$/, '.js');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, code);
}
