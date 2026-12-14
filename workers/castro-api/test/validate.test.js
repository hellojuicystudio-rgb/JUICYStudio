import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateQuote, validateStatus, validateBudget } from '../src/validate.js';

const ok = {
  name: 'Cliente Teste', phone: '(00) 00000-0000', eventType: 'Churrasco', guestCount: 30,
  cityNeighborhood: 'Goiânia', email: 'usuario-teste@example.com',
};

test('pedido válido gera linha com status nova e sem orçamento', () => {
  const r = validateQuote(ok);
  assert.equal(r.error, undefined);
  assert.equal(r.row.status, 'nova');
  assert.equal(r.row.quoted_value, null);
  assert.equal(r.row.observations, null);
  assert.equal(r.row.customer_phone_digits, '00000000000');
});

test('cliente não consegue forçar orçamento ou status no pedido público', () => {
  const r = validateQuote({ ...ok, status: 'confirmada', quotedValue: 999, observations: 'x' });
  assert.equal(r.row.status, 'nova');
  assert.equal(r.row.quoted_value, null);
  assert.equal(r.row.observations, null);
});

test('rejeita convidados fora da faixa e telefone curto', () => {
  assert.ok(validateQuote({ ...ok, guestCount: 0 }).error);
  assert.ok(validateQuote({ ...ok, guestCount: 5001 }).error);
  assert.ok(validateQuote({ ...ok, phone: '123' }).error);
});

test('aceita datas reais e rejeita datas de calendário inexistentes', () => {
  assert.equal(validateQuote({ ...ok, eventDate: '2024-02-29' }).row.event_date, '2024-02-29');
  assert.equal(validateQuote({ ...ok, eventDate: '2026-02-31' }).error, 'Data do evento inválida');
  assert.equal(validateQuote({ ...ok, eventDate: '2025-02-29' }).error, 'Data do evento inválida');
});

test('rejeita e-mail que excede o limite sem truncar silenciosamente', () => {
  const email = 'a'.repeat(245) + '@example.com';
  assert.equal(validateQuote({ ...ok, email }).error, 'E-mail inválido');
});

test('status administrativo só aceita valores conhecidos', () => {
  assert.equal(validateStatus({ status: 'nova' }).error, 'Status inválido');
  assert.equal(validateStatus({ status: 'confirmada' }).status, 'confirmada');
});

test('orçamento aceita vazio e rejeita negativo', () => {
  assert.equal(validateBudget({ quotedValue: '' }).value, null);
  assert.ok(validateBudget({ quotedValue: -1 }).error);
});


test('rejeita coerções numéricas de booleanos, arrays e objetos', () => {
  for (const guestCount of [true, false, [], {}, [2]]) {
    assert.ok(validateQuote({ ...ok, guestCount }).error);
  }
  for (const estimatedValue of [true, false, [], {}]) {
    assert.ok(validateQuote({ ...ok, estimatedValue }).error);
  }
  for (const quotedValue of [true, false, [], {}]) {
    assert.ok(validateBudget({ quotedValue }).error);
  }
});

test('orçamento exige objeto e só permite limpeza explícita', () => {
  for (const body of [null, true, false, [], 'texto', 10]) {
    assert.ok(validateBudget(body).error);
  }
  assert.equal(validateBudget({ quotedValue: '' }).value, null);
});

test('validação de pedido rejeita arrays como corpo', () => {
  assert.ok(validateQuote([]).error);
});
