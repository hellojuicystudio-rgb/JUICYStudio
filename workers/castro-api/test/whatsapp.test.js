import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRecipient, sendWhatsAppText } from '../src/whatsapp.js';

const env = { WHATSAPP_TOKEN: 'TOKEN_FAKE_TESTE', WHATSAPP_PHONE_NUMBER_ID: '1485463344653625' };

test('normaliza destinatário para dígitos', () => {
  assert.equal(normalizeRecipient('+55 (11) 99999-0000'), '5511999990000');
  assert.equal(normalizeRecipient('123'), null);
});

test('sem configuração, não envia', async () => {
  const r = await sendWhatsAppText({}, '5511999990000', 'oi', () => { throw new Error('não deveria chamar'); });
  assert.equal(r.error, 'WHATSAPP_NOT_CONFIGURED');
});

test('monta a chamada Graph API com token no header', async () => {
  let call;
  const fake = async (url, opts) => { call = { url, opts }; return { ok: true, json: async () => ({ messages: [{ id: 'wamid.1' }] }) }; };
  const r = await sendWhatsAppText(env, '+55 11 99999-0000', 'Olá', fake);
  assert.equal(call.url, 'https://graph.facebook.com/v21.0/1485463344653625/messages');
  assert.equal(call.opts.headers.Authorization, 'Bearer TOKEN_FAKE_TESTE');
  assert.equal(JSON.parse(call.opts.body).to, '5511999990000');
  assert.deepEqual(r, { ok: true, status: 200, messageId: 'wamid.1' });
});

test('não vaza o corpo de erro da Graph API', async () => {
  const fake = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'detalhe interno' } }) });
  const r = await sendWhatsAppText(env, '5511999990000', 'oi', fake);
  assert.equal(r.error, 'WHATSAPP_SEND_FAILED');
  assert.ok(!JSON.stringify(r).includes('detalhe interno'));
});

test('rejeita mensagem vazia', async () => {
  const r = await sendWhatsAppText(env, '5511999990000', '   ', async () => { throw new Error('x'); });
  assert.equal(r.error, 'INVALID_BODY');
});
