import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  scanDocumentationContract,
  scanStyleConsistency,
  scanUiContracts,
} from './validate-ui-contracts.mjs';

async function createFixture(files) {
  const root = await mkdtemp(join(tmpdir(), 'organiza-ui-contracts-'));

  await Promise.all(
    Object.entries(files).map(async ([relativePath, content]) => {
      const filePath = join(root, relativePath);
      await mkdir(join(filePath, '..'), { recursive: true });
      await writeFile(filePath, content, 'utf8');
    }),
  );

  return root;
}

test('rejects legacy UI directive consumers, raw material usages, and feature-owned component appearance rules', async () => {
  const root = await createFixture({
    'src/app/features/demo/demo.component.ts':
      "import { EnrButtonDirective } from '../../shared/ui';\nimport { MatIconModule } from '@angular/material/icon';",
    'src/app/features/demo/demo.component.html':
      '<button enrButton="primary">Salvar</button>\n<mat-icon>star</mat-icon>\n<button mat-button>Clique</button>',
    'src/app/features/demo/demo.component.scss': `
      .mat-mdc-button { color: pink; }
      .demo {
        --mdc-outlined-text-field-outline-color: pink;
        backdrop-filter: blur(8px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        border-radius: 9999px;
      }
    `,
  });

  try {
    const violations = await scanUiContracts(root);
    const codes = violations.map((violation) => violation.code);

    assert.deepEqual(codes, [
      'legacy-directive-import',
      'legacy-directive-selector',
      'feature-raw-material-tag',
      'feature-raw-material-button-attr',
      'feature-raw-button',
      'feature-raw-material-module-import',
      'feature-material-selector',
      'feature-material-token',
      'feature-glass-rule',
      'feature-raw-box-shadow',
      'feature-raw-border-radius',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('rejects native buttons and title tooltips but keeps Enr title inputs and the showcase', async () => {
  const root = await createFixture({
    'src/app/features/demo/demo.component.html':
      '<enr-page-header title="Meus eventos" />\n<p class="x" [title]="event.location">x</p>',
    'src/app/features/other/other.component.html':
      '<button type="button" (click)="go()">Ir</button>',
    'src/app/features/design-system/showcase.component.html':
      '<button type="button" class="enr-ds-season-card">Natal</button>',
  });

  try {
    const violations = await scanUiContracts(root);
    assert.deepEqual(
      violations.map((violation) => [violation.code, violation.file.replaceAll('\\', '/')]),
      [
        ['feature-raw-button', 'src/app/features/other/other.component.html'],
        ['feature-native-tooltip', 'src/app/features/demo/demo.component.html'],
      ],
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('permits component-owned appearance rules and a clean feature consumer', async () => {
  const root = await createFixture({
    'src/app/shared/ui/actions/enr-button.component.scss': `
      .enr-button { --mdc-filled-button-container-color: var(--enr-primary); }
    `,
    'src/app/features/demo/demo.component.ts':
      "import { EnrButtonComponent } from '../../shared/ui';",
    'src/app/features/demo/demo.component.html': '<enr-button label="Salvar" />',
    'src/app/features/demo/demo.component.scss': '.demo { display: grid; gap: 16px; }',
  });

  try {
    assert.deepEqual(await scanUiContracts(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('requires every closed public component to have recommended documentation and marks directives as legacy', async () => {
  const root = await createFixture({
    'src/app/shared/ui/index.ts': `
      export { EnrButtonComponent } from './actions/enr-button.component';
      export { EnrButtonDirective } from './actions/enr-button.directive';
    `,
    'DESIGN.md': '## Componentes\n### EnrButtonComponent\nUso recomendado: `<enr-button />`',
  });

  try {
    assert.deepEqual(await scanDocumentationContract(root), [
      {
        code: 'documentation-legacy-directive',
        file: 'DESIGN.md',
        line: 1,
        message:
          'Documente diretivas de compatibilidade como legadas e direcione novos usos ao componente fechado.',
      },
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('rejects undefined tokens, literal typography and motion, dark selectors and dead mdc tokens', async () => {
  const root = await createFixture({
    'src/app/shared/ui/tokens/_semantic.scss': ':root { --enr-primary: #ff4d94; }',
    'src/app/features/demo/demo.component.scss': `
      .demo {
        color: var(--enr-missing);
        font-size: 14px;
        transition: color 160ms ease;
        --mdc-outlined-text-field-outline-color: red;
        outline-color: var(--enr-motion-var(--enr-primary));
        .dark & { color: var(--enr-primary); }
      }
    `,
  });

  try {
    const codes = (await scanStyleConsistency(root)).map((violation) => violation.code);
    assert.deepEqual(codes, [
      'undefined-token',
      'raw-typography',
      'raw-motion',
      'dark-mode-selector',
      'dead-mdc-token',
      'malformed-token-reference',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('accepts token-based styles, optional hooks with fallbacks and literals inside tokens', async () => {
  const root = await createFixture({
    'src/app/shared/ui/tokens/_foundation.scss':
      ':root { --enr-font-size-sm: 0.875rem; --enr-motion-fast: 160ms; --enr-motion-ease: ease; }',
    'src/app/features/demo/demo.component.scss': `
      .demo {
        width: var(--enr-hook-width, 100%);
        font-size: var(--enr-font-size-sm);
        line-height: normal;
        transition: color var(--enr-motion-fast) var(--enr-motion-ease);
      }
    `,
  });

  try {
    assert.deepEqual(await scanStyleConsistency(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
