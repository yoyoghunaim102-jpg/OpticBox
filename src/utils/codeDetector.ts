export interface DetectedFileSpec {
  language: string;
  extension: string;
  mimeType: string;
  suggestedName: string;
}

export const COMMON_EXTENSIONS: Array<{ ext: string; label: string; mime: string }> = [
  { ext: 'ts', label: 'TypeScript', mime: 'text/typescript' },
  { ext: 'tsx', label: 'TSX (React)', mime: 'text/typescript' },
  { ext: 'js', label: 'JavaScript', mime: 'text/javascript' },
  { ext: 'jsx', label: 'JSX (React)', mime: 'text/javascript' },
  { ext: 'py', label: 'Python', mime: 'text/x-python' },
  { ext: 'html', label: 'HTML', mime: 'text/html' },
  { ext: 'css', label: 'CSS', mime: 'text/css' },
  { ext: 'json', label: 'JSON', mime: 'application/json' },
  { ext: 'md', label: 'Markdown', mime: 'text/markdown' },
  { ext: 'sql', label: 'SQL', mime: 'application/sql' },
  { ext: 'sh', label: 'Shell Script', mime: 'application/x-sh' },
  { ext: 'yaml', label: 'YAML', mime: 'text/yaml' },
  { ext: 'xml', label: 'XML', mime: 'application/xml' },
  { ext: 'svg', label: 'SVG', mime: 'image/svg+xml' },
  { ext: 'java', label: 'Java', mime: 'text/x-java-source' },
  { ext: 'c', label: 'C', mime: 'text/x-c' },
  { ext: 'cpp', label: 'C++', mime: 'text/x-c++src' },
  { ext: 'cs', label: 'C#', mime: 'text/plain' },
  { ext: 'go', label: 'Go', mime: 'text/x-go' },
  { ext: 'rs', label: 'Rust', mime: 'text/x-rustsrc' },
  { ext: 'php', label: 'PHP', mime: 'application/x-httpd-php' },
  { ext: 'rb', label: 'Ruby', mime: 'text/x-ruby' },
  { ext: 'swift', label: 'Swift', mime: 'text/x-swift' },
  { ext: 'kt', label: 'Kotlin', mime: 'text/x-kotlin' },
  { ext: 'dart', label: 'Dart', mime: 'application/dart' },
  { ext: 'csv', label: 'CSV', mime: 'text/csv' },
  { ext: 'toml', label: 'TOML', mime: 'application/toml' },
  { ext: 'env', label: 'ENV', mime: 'text/plain' },
  { ext: 'txt', label: 'Plain Text', mime: 'text/plain' },
];

export function getMimeType(ext: string): string {
  const clean = ext.replace(/^\./, '').toLowerCase();
  const found = COMMON_EXTENSIONS.find((e) => e.ext === clean);
  return found?.mime ?? 'text/plain;charset=utf-8';
}

export function detectCodeLanguage(code: string): DetectedFileSpec {
  const s = code.trim();
  if (!s) {
    return { language: 'Plain Text', extension: 'txt', mimeType: 'text/plain', suggestedName: 'snippet' };
  }

  // JSON check
  if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
    try {
      JSON.parse(s);
      return { language: 'JSON', extension: 'json', mimeType: 'application/json', suggestedName: 'data' };
    } catch {
      // not strict JSON
    }
  }

  if (/^<svg[\s>]/i.test(s)) {
    return { language: 'SVG', extension: 'svg', mimeType: 'image/svg+xml', suggestedName: 'graphic' };
  }
  if (/<!doctype\s+html|<html[\s>]|<head[\s>]|<body[\s>]/i.test(s)) {
    return { language: 'HTML', extension: 'html', mimeType: 'text/html', suggestedName: 'index' };
  }
  if (/^<\?xml\s/i.test(s)) {
    return { language: 'XML', extension: 'xml', mimeType: 'application/xml', suggestedName: 'config' };
  }
  if (/^<\?php/i.test(s)) {
    return { language: 'PHP', extension: 'php', mimeType: 'application/x-httpd-php', suggestedName: 'index' };
  }
  if (/^#!.*(bash|sh|zsh)/m.test(s) || /\b(echo|fi|esac|chmod|export)\b/.test(s) && /^\s*(if \[|for .+ in )/m.test(s)) {
    return { language: 'Shell Script', extension: 'sh', mimeType: 'application/x-sh', suggestedName: 'script' };
  }
  if (/^\s*FROM\s+\S+/m.test(s) && /^\s*(RUN|CMD|COPY|WORKDIR)\s+/m.test(s)) {
    return { language: 'Dockerfile', extension: 'dockerfile', mimeType: 'text/plain', suggestedName: 'Dockerfile' };
  }
  if (/\b(SELECT|INSERT\s+INTO|CREATE\s+TABLE|UPDATE\s+\w+\s+SET|ALTER\s+TABLE)\b/i.test(s)) {
    return { language: 'SQL', extension: 'sql', mimeType: 'application/sql', suggestedName: 'query' };
  }
  if (/\bpackage\s+main\b/.test(s) || /\bfunc\s+\w+\(.*\)\s*\{/.test(s) && /\bfmt\./.test(s)) {
    return { language: 'Go', extension: 'go', mimeType: 'text/x-go', suggestedName: 'main' };
  }
  if (/\bfn\s+main\s*\(\)/.test(s) || /\blet\s+mut\s+\w+/.test(s) || /\bprintln!\(/.test(s)) {
    return { language: 'Rust', extension: 'rs', mimeType: 'text/x-rustsrc', suggestedName: 'main' };
  }
  if (/#include\s*<iostream>|std::(cout|vector|string)/.test(s)) {
    return { language: 'C++', extension: 'cpp', mimeType: 'text/x-c++src', suggestedName: 'main' };
  }
  if (/#include\s*<stdio\.h>|\bprintf\s*\(/.test(s)) {
    return { language: 'C', extension: 'c', mimeType: 'text/x-c', suggestedName: 'main' };
  }
  if (/\bpublic\s+static\s+void\s+main\b|\bSystem\.out\.println\b/.test(s)) {
    return { language: 'Java', extension: 'java', mimeType: 'text/x-java-source', suggestedName: 'Main' };
  }
  if (/\busing\s+System;|\bConsole\.WriteLine\b/.test(s)) {
    return { language: 'C#', extension: 'cs', mimeType: 'text/plain', suggestedName: 'Program' };
  }
  if (/^\s*(def\s+\w+\s*\(|import\s+\w+|from\s+\w+\s+import\s+|if\s+__name__\s*==)/m.test(s)) {
    return { language: 'Python', extension: 'py', mimeType: 'text/x-python', suggestedName: 'main' };
  }
  if (/\b(interface|type)\s+\w+.*=|\b:\s*(string|number|boolean|React\.)\b/.test(s)) {
    if (/<[A-Z]\w*[\s/>]|return\s*\(\s*</.test(s)) {
      return { language: 'TSX (React)', extension: 'tsx', mimeType: 'text/typescript', suggestedName: 'Component' };
    }
    return { language: 'TypeScript', extension: 'ts', mimeType: 'text/typescript', suggestedName: 'index' };
  }
  if (/\b(const|let|var|function|export|import)\b/.test(s)) {
    if (/<[A-Z]\w*[\s/>]|return\s*\(\s*</.test(s)) {
      return { language: 'JSX (React)', extension: 'jsx', mimeType: 'text/javascript', suggestedName: 'Component' };
    }
    return { language: 'JavaScript', extension: 'js', mimeType: 'text/javascript', suggestedName: 'index' };
  }
  if (/[.#]?[\w-]+\s*\{[^}]*:[^}]+;/.test(s) || /@media\s|@import\s+"tailwindcss"/.test(s)) {
    return { language: 'CSS', extension: 'css', mimeType: 'text/css', suggestedName: 'styles' };
  }
  if (/^#{1,6}\s+.+/m.test(s) && /(\*\*.*\*\*|```|^\s*[-*]\s+)/m.test(s)) {
    return { language: 'Markdown', extension: 'md', mimeType: 'text/markdown', suggestedName: 'README' };
  }
  if (/^[\w-]+:\s+.+\n(\s+[\w-]+:\s+.+)/m.test(s)) {
    return { language: 'YAML', extension: 'yaml', mimeType: 'text/yaml', suggestedName: 'config' };
  }
  if (/^[A-Z0-9_]+=[^\n]+/m.test(s) && !s.includes('{')) {
    return { language: 'ENV', extension: 'env', mimeType: 'text/plain', suggestedName: '.env' };
  }

  return { language: 'Plain Text', extension: 'txt', mimeType: 'text/plain', suggestedName: 'snippet' };
}

export function downloadCodeAsFile(
  content: string,
  fileName: string,
  extension: string,
  lineEnding: 'lf' | 'crlf' = 'lf'
): string {
  const normalized =
    lineEnding === 'crlf'
      ? content.replace(/\r?\n/g, '\r\n')
      : content.replace(/\r\n/g, '\n');

  const cleanExt = extension.trim().replace(/^\.+/, '');
  const cleanName = (fileName.trim() || 'snippet').replace(/[/\\?%*:|"<>]/g, '_');

  const fullFileName =
    cleanExt && !cleanName.toLowerCase().endsWith(`.${cleanExt.toLowerCase()}`)
      ? `${cleanName}.${cleanExt}`
      : cleanName;

  const mime = getMimeType(cleanExt);
  const blob = new Blob([normalized], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = fullFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return fullFileName;
}
