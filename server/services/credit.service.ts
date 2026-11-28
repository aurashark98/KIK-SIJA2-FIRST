import { dbGet, dbRun, dbTransaction } from '../db/database.js';

export const CREDIT_COSTS = {
  COPYWRITING: 1,
  PRODUCT_VISION: 1,
  BACKGROUND_REMOVAL: 2,
  BACKGROUND_REPLACEMENT: 3,
  IMAGE_ENHANCEMENT: 2,
  DESIGN_ASSISTANT: 1,
  MARKETING_RECOMMENDATION: 1,
} as const;

export interface WalletInfo {
  id: string;
  user_id: string;
  balance: number;
  monthly_quota: number;
  quota_reset_date: string;
}

export class CreditService {
  /**
   * Get current wallet info for a user.
   */
  static async getWallet(userId: string): Promise<WalletInfo> {
    let wallet = await dbGet<WalletInfo>(
      'SELECT id, user_id, balance, monthly_quota, quota_reset_date FROM credit_wallets WHERE user_id = ?',
      [userId]
    );

    if (!wallet) {
      const walletId = `wallet_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const nextMonth = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
      const now = new Date().toISOString();
      await dbRun(
        `INSERT INTO credit_wallets (id, user_id, balance, monthly_quota, quota_reset_date, updated_at)
         VALUES (?, ?, 15, 15, ?, ?)`,
        [walletId, userId, nextMonth, now]
      );
      wallet = {
        id: walletId,
        user_id: userId,
        balance: 15,
        monthly_quota: 15,
        quota_reset_date: nextMonth,
      };
    }

    return wallet;
  }

  /**
   * Check if a user has sufficient credits without modifying state.
   */
  static async hasSufficientCredits(userId: string, amount: number): Promise<boolean> {
    const wallet = await this.getWallet(userId);
    return wallet.balance >= amount;
  }

  /**
   * Transaction-safe deduction of AI credits to prevent overspending / race conditions.
   */
  static async deductCredits(
    userId: string,
    amount: number,
    description: string
  ): Promise<{ success: boolean; balanceAfter: number; message?: string }> {
    return await dbTransaction(async () => {
      const wallet = await this.getWallet(userId);

      if (wallet.balance < amount) {
        throw new Error(
          `Kredit AI tidak mencukupi (Tersedia: ${wallet.balance}, Diperlukan: ${amount}). Silakan upgrade paket untuk melanjutkan.`
        );
      }

      const balanceAfter = wallet.balance - amount;
      const now = new Date().toISOString();

      await dbRun(
        'UPDATE credit_wallets SET balance = ?, updated_at = ? WHERE id = ?',
        [balanceAfter, now, wallet.id]
      );

      const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await dbRun(
        `INSERT INTO credit_transactions (id, wallet_id, user_id, amount, type, description, balance_after, created_at)
         VALUES (?, ?, ?, ?, 'DEBIT', ?, ?, ?)`,
        [txId, wallet.id, userId, amount, description, balanceAfter, now]
      );

      return { success: true, balanceAfter };
    });
  }

  /**
   * Transaction-safe refund of AI credits if AI processing fails.
   */
  static async refundCredits(
    userId: string,
    amount: number,
    description: string
  ): Promise<{ success: boolean; balanceAfter: number }> {
    return await dbTransaction(async () => {
      const wallet = await this.getWallet(userId);
      const balanceAfter = wallet.balance + amount;
      const now = new Date().toISOString();

      await dbRun(
        'UPDATE credit_wallets SET balance = ?, updated_at = ? WHERE id = ?',
        [balanceAfter, now, wallet.id]
      );

      const txId = `tx_ref_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await dbRun(
        `INSERT INTO credit_transactions (id, wallet_id, user_id, amount, type, description, balance_after, created_at)
         VALUES (?, ?, ?, ?, 'REFUND', ?, ?, ?)`,
        [txId, wallet.id, userId, amount, `Pengembalian kredit: ${description}`, balanceAfter, now]
      );

      return { success: true, balanceAfter };
    });
  }

  /**
   * Add credits (by payment, subscription reset, or admin adjustment).
   */
  static async addCredits(
    userId: string,
    amount: number,
    type: 'CREDIT' | 'RESET' | 'ADMIN_ADJUST',
    description: string
  ): Promise<{ success: boolean; balanceAfter: number }> {
    return await dbTransaction(async () => {
      const wallet = await this.getWallet(userId);
      const balanceAfter = wallet.balance + amount;
      const now = new Date().toISOString();

      await dbRun(
        'UPDATE credit_wallets SET balance = ?, updated_at = ? WHERE id = ?',
        [balanceAfter, now, wallet.id]
      );

      const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await dbRun(
        `INSERT INTO credit_transactions (id, wallet_id, user_id, amount, type, description, balance_after, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [txId, wallet.id, userId, amount, type, description, balanceAfter, now]
      );

      return { success: true, balanceAfter };
    });
  }
}
