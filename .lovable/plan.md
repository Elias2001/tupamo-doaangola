

# Correcao de Vulnerabilidade - Rollup

## Problema
O `rollup` tem 2 vulnerabilidades conhecidas (Path Traversal e XSS) que sao corrigidas na versao 4.59.0+.

## Solucao

O `rollup` e uma dependencia do Vite (nao e instalado diretamente). A correccao e adicionar um override no `package.json` para forcar a versao segura:

### Alteracao em `package.json`
Adicionar campo `overrides` (para npm) e `resolutions` (para bun):
```json
{
  "overrides": {
    "rollup": ">=4.59.0"
  }
}
```

Depois reinstalar as dependencias para aplicar a resolucao.

### Ficheiros Modificados
- `package.json` (adicionar override para rollup)

