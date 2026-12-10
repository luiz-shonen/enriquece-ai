import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const wallet = (uid: string) => ({
  name: 'Casa',
  ownerId: uid,
  memberIds: [uid],
  settings: {},
  createdAt: '2026-11-25T00:00:00.000Z',
});

const entry = {
  kind: 'despesa',
  description: 'Água',
  amount: 10500,
  status: 'pendente',
  month: '2026-11',
  dueDate: '2026-11-07',
  paidAt: null,
  nature: 'fixa',
  categoryId: null,
  paymentMethodId: null,
  recurringId: null,
  installment: null,
  notes: '',
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'enriquece-ai-wallet-rules',
    firestore: {
      rules: await readFile(resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8088,
    },
  });
});

afterEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env.cleanup();
});

describe('wallet rules', () => {
  it('lets an account create only its own wallet, with itself as the only member', async () => {
    const db = env.authenticatedContext('luiz').firestore();
    await assertSucceeds(setDoc(doc(db, 'wallets/luiz'), wallet('luiz')));
    await assertFails(setDoc(doc(db, 'wallets/jessica'), wallet('jessica')));
    await assertFails(
      setDoc(doc(db, 'wallets/luiz2'), { ...wallet('luiz'), memberIds: ['luiz', 'x'] }),
    );
  });

  it('keeps a wallet and its entries away from people who are not members', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'wallets/luiz'), wallet('luiz'));
      await setDoc(doc(ctx.firestore(), 'wallets/luiz/transactions/t1'), entry);
    });
    const stranger = env.authenticatedContext('outra').firestore();
    await assertFails(getDoc(doc(stranger, 'wallets/luiz')));
    await assertFails(getDoc(doc(stranger, 'wallets/luiz/transactions/t1')));
    await assertFails(setDoc(doc(stranger, 'wallets/luiz/transactions/t2'), entry));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'wallets/luiz')));
  });

  it('lets members write well-formed entries and refuses broken ones', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'wallets/luiz'), {
        ...wallet('luiz'),
        memberIds: ['luiz', 'jessica'],
      });
    });
    const jessica = env.authenticatedContext('jessica').firestore();
    await assertSucceeds(setDoc(doc(jessica, 'wallets/luiz/transactions/t1'), entry));
    await assertFails(
      setDoc(doc(jessica, 'wallets/luiz/transactions/t2'), { ...entry, amount: 10.5 }),
    );
    await assertFails(
      setDoc(doc(jessica, 'wallets/luiz/transactions/t3'), { ...entry, month: '2026-13' }),
    );
  });

  it('lets only the owner change who is a member', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'wallets/luiz'), {
        ...wallet('luiz'),
        memberIds: ['luiz', 'jessica'],
      });
    });
    const jessica = env.authenticatedContext('jessica').firestore();
    await assertSucceeds(
      updateDoc(doc(jessica, 'wallets/luiz'), { settings: { grouping: 'none' } }),
    );
    await assertFails(updateDoc(doc(jessica, 'wallets/luiz'), { memberIds: ['jessica'] }));
    const luiz = env.authenticatedContext('luiz').firestore();
    await assertSucceeds(updateDoc(doc(luiz, 'wallets/luiz'), { memberIds: ['luiz'] }));
  });
});
