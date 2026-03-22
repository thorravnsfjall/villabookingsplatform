import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { PropertyExpense, ExpenseFormData, ExpenseFrequency } from '../lib/types';

function toMonthly(amount: number, frequency: ExpenseFrequency): number {
  switch (frequency) {
    case 'monthly': return amount;
    case 'quarterly': return amount / 3;
    case 'annual': return amount / 12;
    case 'one_time': return 0;
    default: return amount;
  }
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<PropertyExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('property_expenses')
        .select('*')
        .eq('villa_id', 'villa-1')
        .eq('is_active', true)
        .order('category', { ascending: true });
      if (err) throw err;
      setExpenses(data || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const createExpense = async (data: Omit<ExpenseFormData, 'villa_id' | 'is_active'>): Promise<boolean> => {
    try {
      const { error: err } = await supabase
        .from('property_expenses')
        .insert([{ ...data, villa_id: 'villa-1', is_active: true }]);
      if (err) throw err;
      await fetchExpenses();
      return true;
    } catch (e: unknown) {
      console.error('Create expense error:', e);
      return false;
    }
  };

  const updateExpense = async (id: string, updates: Partial<ExpenseFormData>): Promise<boolean> => {
    try {
      const { error: err } = await supabase
        .from('property_expenses')
        .update(updates)
        .eq('id', id);
      if (err) throw err;
      await fetchExpenses();
      return true;
    } catch (e: unknown) {
      console.error('Update expense error:', e);
      return false;
    }
  };

  const deleteExpense = async (id: string): Promise<boolean> => {
    try {
      const { error: err } = await supabase
        .from('property_expenses')
        .update({ is_active: false })
        .eq('id', id);
      if (err) throw err;
      await fetchExpenses();
      return true;
    } catch (e: unknown) {
      console.error('Delete expense error:', e);
      return false;
    }
  };

  const totalMonthlyExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + toMonthly(e.amount, e.frequency), 0),
    [expenses]
  );

  const totalAnnualExpenses = useMemo(
    () => expenses.reduce((sum, e) => {
      switch (e.frequency) {
        case 'monthly': return sum + e.amount * 12;
        case 'quarterly': return sum + e.amount * 4;
        case 'annual': return sum + e.amount;
        case 'one_time': return sum + e.amount;
        default: return sum;
      }
    }, 0),
    [expenses]
  );

  const expensesByCategory = useMemo(() => {
    const map = new Map<string, { category: string; monthly: number; annual: number; items: PropertyExpense[] }>();
    expenses.forEach((e) => {
      const existing = map.get(e.category) || { category: e.category, monthly: 0, annual: 0, items: [] };
      const monthly = toMonthly(e.amount, e.frequency);
      const annual = e.frequency === 'one_time' ? e.amount : monthly * 12;
      existing.monthly += monthly;
      existing.annual += annual;
      existing.items.push(e);
      map.set(e.category, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.annual - a.annual);
  }, [expenses]);

  return {
    expenses,
    loading,
    error,
    refetch: fetchExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
    totalMonthlyExpenses,
    totalAnnualExpenses,
    expensesByCategory,
    toMonthly,
  };
}
