import React, { useEffect, useState } from 'react';
import {
  DollarSign,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Building2,
  FileCheck2,
  CheckCircle2,
  Download,
  Filter,
} from 'lucide-react';
import { FinanceAccount, FinanceTransaction } from '../types';

export const FinanceView: React.FC = () => {
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api') return;
    let active = true;
    void import('../data/mockInitialData')
      .then((data) => {
        if (!active) return;
        setAccounts(data.INITIAL_FINANCE_ACCOUNTS);
        setTransactions(data.INITIAL_TRANSACTIONS);
      })
      .catch((error: unknown) => {
        console.error('Unable to load local finance fixtures.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  // New transaction
  const [newType, setNewType] = useState<'Income' | 'Expense' | 'Cadre Dues' | 'Logistics Allocation'>('Cadre Dues');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState(2500000);

  const handleCreateTxn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim()) return;

    const newTx = {
      id: `TXN-${Math.floor(Math.random() * 900 + 100)}`,
      date: new Date().toISOString().slice(0, 10),
      type: newType,
      category: 'General Cadre Operations',
      amount: Number(newAmount),
      description: newDesc,
      recordedBy: 'Finance Officer',
      status: 'Approved' as const,
    };
    setTransactions([newTx, ...transactions]);
    setIsModalOpen(false);
    setNewDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-400" />
              <span>Cadre Dues, Accounts & Financial Governance</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded">
              Audited Accounts
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Reconciliation of cadre contributions, mobilization logistics, and banking accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record Transaction</span>
        </button>
      </div>

      {/* Bank Account Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-3 text-xs shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">{acc.bankName}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-800">
                {acc.currency}
              </span>
            </div>

            <div>
              <span className="text-slate-400 text-[11px] block">{acc.accountName}</span>
              <span className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5 block">
                {acc.currency} {acc.balance.toLocaleString()}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-mono">{acc.accountNumber}</span>
              <span>Reconciled: {acc.lastReconciled}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-sm text-white">Recent Financial Transactions & Dues</h3>
          <span className="text-xs text-slate-400">All amounts in UGX / Equivalent</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-amber-400">{tx.id}</td>
                  <td className="py-3 px-4 text-slate-400 font-mono">{tx.date}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-950 text-blue-300 border border-blue-800">
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-white">{tx.description}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                    UGX {tx.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{tx.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Txn Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 text-xs text-slate-200">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-400" />
              <span>Record Financial Transaction</span>
            </h3>

            <form onSubmit={handleCreateTxn} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1 font-bold">Transaction Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="Cadre Dues">Cadre Dues Collection</option>
                  <option value="Logistics Allocation">Logistics Allocation</option>
                  <option value="Income">General Voluntary Contribution</option>
                  <option value="Expense">Operational Expense</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-bold">Amount (UGX)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={newAmount}
                  onChange={(e) => setNewAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-bold">Description / Allocation</label>
                <textarea
                  rows={3}
                  required
                  placeholder="State purpose, voucher reference, or district chapter..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
