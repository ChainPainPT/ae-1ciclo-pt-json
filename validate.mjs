#!/usr/bin/env node
/**
 * Validador estrutural, referencial, linguístico e Zero-PII para ae-1ciclo-pt-json (zero dependências externas).
 * Verifica conformidade estrita com schema.json (incluindo campos opcionais tipados), coerência de metadata,
 * os 5 domínios oficiais em mat.json, unicidade de IDs, intervalos de ano (1..4), diferenciação DUA de 3 níveis,
 * integridade referencial do grafo de pre_requisitos (p.id), estrutura de distratores_iave, guarda anti-pt-BR,
 * padrões truncados e guarda básica Zero-PII.
 *
 * Uso: node validate.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.json');
const dataDir = path.join(__dirname, 'data');

const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
const requiredTop = schema.required || [];
const topProps = schema.properties || {};
const itemSchema = schema.properties?.itens?.items || {};
const requiredItem = itemSchema.required || [];
const itemProps = itemSchema.properties || {};
const requiredDua = itemSchema.properties?.diferenciacao_dua?.required || [];
const requiredPreReq = itemSchema.properties?.pre_requisitos?.items?.required || [];

const MAT_OFFICIAL_DOMAINS = new Set([
  'Capacidades Matemáticas',
  'Números',
  'Álgebra',
  'Dados e Probabilidades',
  'Geometria e Medida',
]);

// Padrões simples de guarda Zero-PII (emails ou telefones PT acidentais)
const PII_PATTERNS = [
  { name: 'email', re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { name: 'telefone_pt', re: /\b(?:\+351\s?)?(?:9[1236]\d|2\d{2})[\s-]?\d{3}[\s-]?\d{3}\b/ },
];

// Guarda anti-pt-BR (termos inequívocos)
const PT_BR_PATTERNS = [
  { label: 'de ponta cabeça', re: /\bde ponta cabe[çc]a\b/i },
  { label: 'trena', re: /\btrenas?\b/i },
  { label: 'conceitual/conceituais', re: /\bconceituai?s?\b/i },
  { label: 'planejamento', re: /\bplanejamento\w*\b/i },
  { label: 'gerenciamento', re: /\bgerenciamento\w*\b/i },
  { label: 'equipe', re: /\bequipes?\b/i },
  { label: 'esporte', re: /\besportes?\b/i },
  { label: 'gabarito', re: /\bgabaritos?\b/i },
  { label: 'ônibus', re: /\b[ôo]nibus\b/i },
  { label: 'suco', re: /\bsucos?\b/i },
  { label: 'xícara', re: /\bx[íi]caras?\b/i },
  { label: 'banheiro', re: /\bbanheiros?\b/i },
  { label: 'camiseta', re: /\bcamisetas?\b/i },
  { label: 'geladeira', re: /\bgeladeiras?\b/i },
  { label: 'sacola', re: /\bsacolas?\b/i },
  { label: 'deletar', re: /\bdeletar\b/i },
  { label: 'celular', re: /\bcelulares?\b/i },
];

const TRUNCATED_PATTERNS = [
  { label: 'Ex: = ...', re: /\bEx\.?:\s*=\s*/i },
];

function actualType(val) {
  if (val === null) return 'null';
  if (Array.isArray(val)) return 'array';
  return typeof val;
}

function matchesSchemaType(val, expected) {
  const allowed = Array.isArray(expected) ? expected : [expected];
  const t = actualType(val);
  return allowed.some((exp) => {
    if (exp === 'integer') return typeof val === 'number' && Number.isInteger(val);
    if (exp === 'number') return typeof val === 'number' && Number.isFinite(val);
    return t === exp;
  });
}

function validateValueAgainstPropSchema(val, propSchema, loc, errs) {
  if (!propSchema || typeof propSchema !== 'object') return;
  if (propSchema.type && !matchesSchemaType(val, propSchema.type)) {
    const expStr = Array.isArray(propSchema.type) ? propSchema.type.join('|') : propSchema.type;
    errs.push(`${loc}: tipo inválido (esperado ${expStr}, obtido ${actualType(val)})`);
    return;
  }
  if (Array.isArray(propSchema.enum) && !propSchema.enum.includes(val)) {
    errs.push(`${loc}: valor ${JSON.stringify(val)} fora do enum ${JSON.stringify(propSchema.enum)}`);
  }
  if (typeof val === 'string' && typeof propSchema.minLength === 'number' && val.trim().length < propSchema.minLength) {
    errs.push(`${loc}: string com comprimento insuficiente (minLength=${propSchema.minLength})`);
  }
  if (typeof val === 'number') {
    if (typeof propSchema.minimum === 'number' && val < propSchema.minimum) {
      errs.push(`${loc}: número ${val} < minimum ${propSchema.minimum}`);
    }
    if (typeof propSchema.maximum === 'number' && val > propSchema.maximum) {
      errs.push(`${loc}: número ${val} > maximum ${propSchema.maximum}`);
    }
  }
  if (Array.isArray(val) && propSchema.items) {
    if (typeof propSchema.minItems === 'number' && val.length < propSchema.minItems) {
      errs.push(`${loc}: array com menos de ${propSchema.minItems} elemento(s)`);
    }
    if (!propSchema.items.oneOf) {
      val.forEach((elem, i) => {
        validateValueAgainstPropSchema(elem, propSchema.items, `${loc}[${i}]`, errs);
      });
    }
  }
  if (actualType(val) === 'object' && propSchema.properties) {
    if (Array.isArray(propSchema.required)) {
      for (const reqKey of propSchema.required) {
        if (val[reqKey] === undefined || val[reqKey] === null || val[reqKey] === '') {
          errs.push(`${loc}: campo obrigatório em falta: "${reqKey}"`);
        }
      }
    }
    if (propSchema.additionalProperties === false) {
      for (const k of Object.keys(val)) {
        if (!Object.prototype.hasOwnProperty.call(propSchema.properties, k)) {
          errs.push(`${loc}: propriedade não permitida "${k}"`);
        }
      }
    }
    for (const [k, childSchema] of Object.entries(propSchema.properties)) {
      if (val[k] !== undefined) {
        validateValueAgainstPropSchema(val[k], childSchema, `${loc}.${k}`, errs);
      }
    }
  }
}

const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort();
if (files.length === 0) {
  console.error('ERRO: Nenhum ficheiro JSON encontrado em data/.');
  process.exit(1);
}

const errors = [];
const seenIds = new Map();
const preReqEdges = [];
const globalFieldTypes = new Map();
let totalItems = 0;
let withPaseo = 0;
let withIave = 0;
let withDistratores = 0;
let withPreReq = 0;

for (const file of files) {
  const fullPath = path.join(dataDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  let doc;
  try {
    doc = JSON.parse(raw);
  } catch (err) {
    errors.push(`${file}: JSON inválido (${err.message})`);
    continue;
  }

  for (const key of requiredTop) {
    if (doc[key] === undefined || doc[key] === null || doc[key] === '') {
      errors.push(`${file}: campo obrigatório de topo em falta: "${key}"`);
    }
  }

  for (const [k, def] of Object.entries(topProps)) {
    if (k === 'itens') continue;
    if (doc[k] !== undefined) {
      validateValueAgainstPropSchema(doc[k], def, `${file}.${k}`, errors);
    }
  }

  if (!Array.isArray(doc.itens) || doc.itens.length === 0) {
    errors.push(`${file}: "itens" deve ser um array não vazio`);
    continue;
  }

  for (const { name, re } of PII_PATTERNS) {
    if (re.test(raw)) {
      errors.push(`${file}: possível padrão PII detetado (${name})`);
    }
  }

  for (const { label, re } of PT_BR_PATTERNS) {
    if (re.test(raw)) {
      errors.push(`${file}: termo pt-BR detetado ("${label}")`);
    }
  }

  for (const { label, re } of TRUNCATED_PATTERNS) {
    if (re.test(raw)) {
      errors.push(`${file}: possível texto truncado detetado ("${label}")`);
    }
  }

  const usedDomains = new Set();

  doc.itens.forEach((item, idx) => {
    totalItems += 1;
    const loc = `${file}#itens[${idx}] (${item?.id || 'sem-id'})`;

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${loc}: item deve ser um objeto`);
      return;
    }

    for (const key of requiredItem) {
      const val = item[key];
      if (val === undefined || val === null || val === '') {
        errors.push(`${loc}: campo obrigatório em falta: "${key}"`);
      }
    }

    // Validação estrita de todos os campos declarados em schema.json (incluindo opcionais)
    for (const [k, def] of Object.entries(itemProps)) {
      if (k === 'pre_requisitos' || k === 'distratores_iave' || k === 'diferenciacao_dua') continue;
      if (item[k] !== undefined) {
        validateValueAgainstPropSchema(item[k], def, `${loc}.${k}`, errors);
      }
    }

    // Registo global de tipos por campo para detetar polimorfismo entre ficheiros
    for (const [k, v] of Object.entries(item)) {
      if (v === undefined) continue;
      if (!globalFieldTypes.has(k)) globalFieldTypes.set(k, new Map());
      const typeMap = globalFieldTypes.get(k);
      const t = actualType(v);
      if (!typeMap.has(t)) typeMap.set(t, new Set());
      typeMap.get(t).add(file);
    }

    if (typeof item.dominio === 'string' && item.dominio.trim()) {
      usedDomains.add(item.dominio);
      if (file === 'mat.json' && !MAT_OFFICIAL_DOMAINS.has(item.dominio)) {
        errors.push(`${loc}: domínio "${item.dominio}" não pertence aos 5 domínios oficiais das AE Matemática`);
      }
    }

    if (typeof item.id !== 'string' || item.id.trim().length < 3) {
      errors.push(`${loc}: "id" deve ser uma string com >= 3 caracteres`);
    } else if (seenIds.has(item.id)) {
      errors.push(`${loc}: "id" duplicado (já usado em ${seenIds.get(item.id)})`);
    } else {
      seenIds.set(item.id, file);
    }

    if (!Array.isArray(item.ano) || item.ano.length === 0) {
      errors.push(`${loc}: "ano" deve ser um array não vazio de inteiros (1..4)`);
    } else {
      const seenAnos = new Set();
      for (const a of item.ano) {
        if (!Number.isInteger(a) || a < 1 || a > 4) {
          errors.push(`${loc}: valor inválido em "ano": ${JSON.stringify(a)}`);
        }
        if (seenAnos.has(a)) {
          errors.push(`${loc}: valor duplicado em "ano": ${a}`);
        }
        seenAnos.add(a);
      }
    }

    if (!item.diferenciacao_dua || typeof item.diferenciacao_dua !== 'object' || Array.isArray(item.diferenciacao_dua)) {
      errors.push(`${loc}: "diferenciacao_dua" em falta ou inválido`);
    } else {
      for (const dk of requiredDua) {
        if (typeof item.diferenciacao_dua[dk] !== 'string' || item.diferenciacao_dua[dk].trim().length === 0) {
          errors.push(`${loc}: "diferenciacao_dua.${dk}" obrigatório e não vazio`);
        }
      }
    }

    if (item.pre_requisitos !== undefined) {
      if (!Array.isArray(item.pre_requisitos)) {
        errors.push(`${loc}: "pre_requisitos" deve ser um array`);
      } else {
        item.pre_requisitos.forEach((pr, pIdx) => {
          if (!pr || typeof pr !== 'object' || Array.isArray(pr)) {
            errors.push(`${loc}.pre_requisitos[${pIdx}]: deve ser um objeto estruturado`);
            return;
          }
          for (const pk of requiredPreReq) {
            if (typeof pr[pk] !== 'string' || pr[pk].trim().length === 0) {
              errors.push(`${loc}.pre_requisitos[${pIdx}]: campo obrigatório "${pk}" em falta ou vazio`);
            }
          }
          if (typeof pr.id === 'string' && pr.id.trim().length >= 3) {
            preReqEdges.push({ from: item.id, to: pr.id, loc });
          }
        });
      }
    }

    if (item.distratores_iave !== undefined) {
      if (!Array.isArray(item.distratores_iave)) {
        errors.push(`${loc}: "distratores_iave" deve ser um array`);
      } else {
        item.distratores_iave.forEach((d, dIdx) => {
          if (typeof d === 'string') {
            if (d.trim().length === 0) errors.push(`${loc}.distratores_iave[${dIdx}]: string vazia`);
          } else if (d && typeof d === 'object' && !Array.isArray(d)) {
            if (
              typeof d.erro_comum !== 'string' ||
              d.erro_comum.trim().length === 0 ||
              typeof d.distrator_gerado !== 'string' ||
              d.distrator_gerado.trim().length === 0
            ) {
              errors.push(`${loc}.distratores_iave[${dIdx}]: objeto deve conter "erro_comum" e "distrator_gerado"`);
            }
          } else {
            errors.push(`${loc}.distratores_iave[${dIdx}]: deve ser string ou objeto { erro_comum, distrator_gerado }`);
          }
        });
      }
    }

    if (Array.isArray(item.paseo) && item.paseo.length > 0) withPaseo += 1;
    if (typeof item.alertas_iave === 'string' && item.alertas_iave.trim().length > 0) withIave += 1;
    if (Array.isArray(item.distratores_iave) && item.distratores_iave.length > 0) withDistratores += 1;
    if (Array.isArray(item.pre_requisitos) && item.pre_requisitos.length > 0) withPreReq += 1;
  });

  // Coerência de metadata (total_items e dominios)
  if (doc.metadata && typeof doc.metadata === 'object') {
    if (doc.metadata.total_items !== undefined && doc.metadata.total_items !== doc.itens.length) {
      errors.push(`${file}: metadata.total_items (${doc.metadata.total_items}) != itens.length (${doc.itens.length})`);
    }
    if (Array.isArray(doc.metadata.dominios)) {
      const metaDomSet = new Set(doc.metadata.dominios);
      const missingInMeta = [...usedDomains].filter((d) => !metaDomSet.has(d));
      const extraInMeta = [...metaDomSet].filter((d) => !usedDomains.has(d));
      if (missingInMeta.length > 0) {
        errors.push(`${file}: metadata.dominios omite domínio(s) usado(s): ${missingInMeta.join(', ')}`);
      }
      if (extraInMeta.length > 0) {
        errors.push(`${file}: metadata.dominios lista domínio(s) sem itens: ${extraInMeta.join(', ')}`);
      }
    }
  }

  console.log(`  OK  ${file.padEnd(10)} · ${String(doc.itens.length).padStart(2)} itens · ${doc.disciplina}`);
}

// Integridade referencial do grafo de pre_requisitos
let validEdges = 0;
for (const edge of preReqEdges) {
  if (!seenIds.has(edge.to)) {
    errors.push(`${edge.loc}: pre_requisitos.id "${edge.to}" não existe no dataset`);
  } else {
    validEdges += 1;
  }
}

// Guarda global anti-polimorfismo entre ficheiros
const polymorphicFields = [];
for (const [field, typeMap] of globalFieldTypes.entries()) {
  if (typeMap.size > 1) {
    const summary = [...typeMap.entries()]
      .map(([t, fSet]) => `${t}(${[...fSet].join(',')})`)
      .join(' vs ');
    polymorphicFields.push(`${field}: ${summary}`);
    errors.push(`Polimorfismo global detetado em "${field}": ${summary}`);
  }
}

console.log('\n--- Resumo de Validação ---');
console.log(`Ficheiros: ${files.length} | Itens validados: ${totalItems} | IDs únicos: ${seenIds.size}`);
console.log(`Grafo pre_requisitos: ${validEdges}/${preReqEdges.length} ligações válidas (em ${withPreReq} itens)`);
console.log(`Polimorfismo entre ficheiros: ${polymorphicFields.length === 0 ? '0 (uniforme)' : polymorphicFields.join(' ; ')}`);
console.log(`Cobertura opcional -> PASEO: ${withPaseo}/${totalItems} | Alertas IAVE: ${withIave}/${totalItems} | Distratores IAVE: ${withDistratores}/${totalItems}`);

if (errors.length > 0) {
  console.error(`\nFALHA: ${errors.length} erro(s) encontrado(s):`);
  for (const e of errors.slice(0, 50)) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('\nPASSOU: 100% dos ficheiros, descritores, metadados e ligações do grafo cumprem schema.json, PT-PT e Zero-PII.');
