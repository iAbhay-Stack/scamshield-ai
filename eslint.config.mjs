import { defineConfig, globalIgnores } from 'eslint/config';
import vitals from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';
export default defineConfig([...vitals, ...ts, globalIgnores(['.next/**', '.verify/**', '.npm-cache/**', 'next-env.d.ts', 'public/ocr/**'])]);
