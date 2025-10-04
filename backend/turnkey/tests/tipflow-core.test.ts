import { describe, expect, it, beforeEach } from 'vitest';
import { Cl } from '@stacks/transactions';

const accounts = simnet.getAccounts();
const deployer = accounts.get('deployer')!;
const wallet1 = accounts.get('wallet_1')!;
const wallet2 = accounts.get('wallet_2')!;
const wallet3 = accounts.get('wallet_3')!;

const contractName = 'tipflow-core';

describe('TipFlow Core Contract', () => {
  describe('Deployment', () => {
    it('should deploy successfully', () => {
      const receipt = simnet.getContractSource(contractName);
      expect(receipt).toBeDefined();
    });

    it('should initialize with zero statistics', () => {
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-platform-stats',
        [],
        deployer
      );

      expect(stats.result).toHaveClarityType(ClarityType.ResponseOk);
      const statsData = Cl.deserialize(stats.result.value);
      expect(statsData['total-tips']).toBe(Cl.uint(0));
      expect(statsData['total-volume']).toBe(Cl.uint(0));
    });
  });

  describe('Basic Tipping', () => {
    it('should allow user to tip another user', () => {
      const tipAmount = 10000; // 0.0001 sBTC (minimum amount)
      const message = Cl.some(Cl.stringUtf8('Great post!'));

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet2), message],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);

      const okValue = Cl.deserialize(result.value);
      expect(okValue['tip-id']).toBe(Cl.uint(0));
      expect(okValue['amount']).toBe(Cl.uint(tipAmount));
      expect(okValue['recipient']).toBe(Cl.principal(wallet2));
    });

    it('should update sender statistics after tip', () => {
      const tipAmount = 50000; // 0.0005 sBTC

      // Send tip
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      // Check sender stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet1)],
        wallet1
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['tips-sent']).toBe(Cl.uint(1));
      expect(statsData['amount-sent']).toBe(Cl.uint(tipAmount));
    });

    it('should update recipient statistics after tip', () => {
      const tipAmount = 50000;

      // Send tip
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      // Check recipient stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet2)],
        wallet2
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['tips-received']).toBe(Cl.uint(1));
      expect(statsData['amount-received']).toBe(Cl.uint(tipAmount));
    });

    it('should update global platform statistics', () => {
      const tipAmount = 100000; // 0.001 sBTC

      // Send tip
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      // Check platform stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-platform-stats',
        [],
        deployer
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['total-tips']).toBe(Cl.uint(1));
      expect(statsData['total-volume']).toBe(Cl.uint(tipAmount));
      expect(statsData['average-tip']).toBe(Cl.uint(tipAmount));
    });

    it('should store tip details correctly', () => {
      const tipAmount = 25000;
      const message = 'Awesome content!';

      // Send tip
      simnet.callPublicFn(
        contractName,
        'tip',
        [
          Cl.uint(tipAmount),
          Cl.principal(wallet2),
          Cl.some(Cl.stringUtf8(message))
        ],
        wallet1
      );

      // Get tip details
      const details = simnet.callReadOnlyFn(
        contractName,
        'get-tip-details',
        [Cl.principal(wallet1), Cl.principal(wallet2), Cl.uint(0)],
        wallet1
      );

      expect(details.result).toHaveClarityType(ClarityType.ResponseOk);
      const tipData = Cl.deserialize(details.result.value);
      expect(tipData['amount']).toBe(Cl.uint(tipAmount));
      expect(tipData['message']).toEqual(Cl.some(Cl.stringUtf8(message)));
    });
  });

  describe('Validation & Error Handling', () => {
    it('should reject tips below minimum amount', () => {
      const tooSmallAmount = 5000; // Below MIN_TIP_AMOUNT (10000)

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tooSmallAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseErr);
      expect(result.value).toBe(Cl.uint(102)); // ERR_INVALID_AMOUNT
    });

    it('should reject self-tipping', () => {
      const tipAmount = 10000;

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet1), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseErr);
      expect(result.value).toBe(Cl.uint(103)); // ERR_SELF_TIP
    });

    it('should reject tips with insufficient balance', () => {
      // Get wallet1's balance
      const balance = simnet.getAssetsMap().get('STX')?.get(wallet1) || 0n;

      // Try to tip more than balance
      const excessiveAmount = Number(balance) + 1000000;

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(excessiveAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseErr);
      expect(result.value).toBe(Cl.uint(101)); // ERR_INSUFFICIENT_BALANCE
    });

    it('should reject messages longer than 280 characters', () => {
      const tipAmount = 10000;
      const longMessage = 'a'.repeat(281); // 281 characters

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [
          Cl.uint(tipAmount),
          Cl.principal(wallet2),
          Cl.some(Cl.stringUtf8(longMessage))
        ],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseErr);
      expect(result.value).toBe(Cl.uint(102)); // ERR_INVALID_AMOUNT
    });

    it('should accept messages up to 280 characters', () => {
      const tipAmount = 10000;
      const maxMessage = 'a'.repeat(280); // Exactly 280 characters

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [
          Cl.uint(tipAmount),
          Cl.principal(wallet2),
          Cl.some(Cl.stringUtf8(maxMessage))
        ],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);
    });
  });

  describe('Multiple Tips', () => {
    it('should handle multiple tips from same user', () => {
      const tipAmount = 10000;

      // Send 3 tips
      for (let i = 0; i < 3; i++) {
        simnet.callPublicFn(
          contractName,
          'tip',
          [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
          wallet1
        );
      }

      // Check sender stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet1)],
        wallet1
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['tips-sent']).toBe(Cl.uint(3));
      expect(statsData['amount-sent']).toBe(Cl.uint(tipAmount * 3));
    });

    it('should assign unique tip IDs', () => {
      const tipAmount = 10000;

      // Send 3 tips
      const results = [];
      for (let i = 0; i < 3; i++) {
        const result = simnet.callPublicFn(
          contractName,
          'tip',
          [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
          wallet1
        );
        results.push(result);
      }

      // Check that tip IDs are sequential
      const tip1Data = Cl.deserialize(results[0].result.value);
      const tip2Data = Cl.deserialize(results[1].result.value);
      const tip3Data = Cl.deserialize(results[2].result.value);

      expect(tip1Data['tip-id']).toBe(Cl.uint(0));
      expect(tip2Data['tip-id']).toBe(Cl.uint(1));
      expect(tip3Data['tip-id']).toBe(Cl.uint(2));
    });

    it('should handle tips between multiple users', () => {
      const tipAmount = 15000;

      // wallet1 tips wallet2
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      // wallet2 tips wallet3
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet3), Cl.none()],
        wallet2
      );

      // wallet3 tips wallet1
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(tipAmount), Cl.principal(wallet1), Cl.none()],
        wallet3
      );

      // Check platform stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-platform-stats',
        [],
        deployer
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['total-tips']).toBe(Cl.uint(3));
      expect(statsData['total-volume']).toBe(Cl.uint(tipAmount * 3));
    });
  });

  describe('Batch Tipping', () => {
    it('should allow batch tipping multiple recipients', () => {
      const tipsList = Cl.list([
        Cl.tuple({
          recipient: Cl.principal(wallet2),
          amount: Cl.uint(10000),
          message: Cl.none()
        }),
        Cl.tuple({
          recipient: Cl.principal(wallet3),
          amount: Cl.uint(20000),
          message: Cl.some(Cl.stringUtf8('Thanks!'))
        })
      ]);

      const { result } = simnet.callPublicFn(
        contractName,
        'batch-tip',
        [tipsList],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);

      // Check that stats updated correctly
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet1)],
        wallet1
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['tips-sent']).toBe(Cl.uint(2));
      expect(statsData['amount-sent']).toBe(Cl.uint(30000));
    });
  });

  describe('Read-Only Functions', () => {
    beforeEach(() => {
      // Set up some test data
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(10000), Cl.principal(wallet2), Cl.none()],
        wallet1
      );
    });

    it('should get user tips sent correctly', () => {
      const result = simnet.callReadOnlyFn(
        contractName,
        'get-user-tips-sent',
        [Cl.principal(wallet1)],
        wallet1
      );

      expect(result.result).toBe(Cl.uint(1));
    });

    it('should get user tips received correctly', () => {
      const result = simnet.callReadOnlyFn(
        contractName,
        'get-user-tips-received',
        [Cl.principal(wallet2)],
        wallet2
      );

      expect(result.result).toBe(Cl.uint(1));
    });

    it('should get user amount sent correctly', () => {
      const result = simnet.callReadOnlyFn(
        contractName,
        'get-user-amount-sent',
        [Cl.principal(wallet1)],
        wallet1
      );

      expect(result.result).toBe(Cl.uint(10000));
    });

    it('should get user amount received correctly', () => {
      const result = simnet.callReadOnlyFn(
        contractName,
        'get-user-amount-received',
        [Cl.principal(wallet2)],
        wallet2
      );

      expect(result.result).toBe(Cl.uint(10000));
    });

    it('should calculate net balance correctly', () => {
      // wallet2 received 10000, now tips 5000 back
      simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(5000), Cl.principal(wallet1), Cl.none()],
        wallet2
      );

      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet2)],
        wallet2
      );

      const statsData = Cl.deserialize(stats.result);
      // Net balance should be 10000 (received) - 5000 (sent) = 5000
      expect(statsData['net-balance']).toBe(Cl.uint(5000));
    });

    it('should return zero for users with no activity', () => {
      const stats = simnet.callReadOnlyFn(
        contractName,
        'get-user-stats',
        [Cl.principal(wallet3)],
        wallet3
      );

      const statsData = Cl.deserialize(stats.result);
      expect(statsData['tips-sent']).toBe(Cl.uint(0));
      expect(statsData['tips-received']).toBe(Cl.uint(0));
      expect(statsData['amount-sent']).toBe(Cl.uint(0));
      expect(statsData['amount-received']).toBe(Cl.uint(0));
      expect(statsData['net-balance']).toBe(Cl.uint(0));
    });
  });

  describe('Event Emission', () => {
    it('should emit tip-sent event on successful tip', () => {
      const tipAmount = 10000;
      const message = 'Great work!';

      const { events } = simnet.callPublicFn(
        contractName,
        'tip',
        [
          Cl.uint(tipAmount),
          Cl.principal(wallet2),
          Cl.some(Cl.stringUtf8(message))
        ],
        wallet1
      );

      // Check for print event
      const printEvent = events.find(e => e.event === 'print_event');
      expect(printEvent).toBeDefined();

      const eventData = printEvent!.data;
      expect(eventData.event).toBe('tip-sent');
      expect(eventData.tipper).toBe(wallet1);
      expect(eventData.recipient).toBe(wallet2);
      expect(eventData.amount).toBe(Cl.uint(tipAmount));
    });
  });

  describe('Edge Cases', () => {
    it('should handle tip with exact minimum amount', () => {
      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(10000), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);
    });

    it('should handle tip with no message', () => {
      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(10000), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);

      // Verify message is stored as none
      const details = simnet.callReadOnlyFn(
        contractName,
        'get-tip-details',
        [Cl.principal(wallet1), Cl.principal(wallet2), Cl.uint(0)],
        wallet1
      );

      const tipData = Cl.deserialize(details.result.value);
      expect(tipData['message']).toEqual(Cl.none());
    });

    it('should handle very large tip amounts', () => {
      const largeTip = 100000000; // 1 sBTC

      const { result } = simnet.callPublicFn(
        contractName,
        'tip',
        [Cl.uint(largeTip), Cl.principal(wallet2), Cl.none()],
        wallet1
      );

      expect(result).toHaveClarityType(ClarityType.ResponseOk);
    });
  });
});
