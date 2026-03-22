import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { PropertySettings } from '../lib/types';

export function usePropertySettings() {
  const [settings, setSettings] = useState<PropertySettings | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('property_settings')
        .select('*')
        .eq('villa_id', 'villa-1')
        .maybeSingle();
      if (error) throw error;
      setSettings(data);
    } catch (e: unknown) {
      console.error('Fetch settings error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const saveSettings = async (data: {
    purchase_price: number;
    current_value: number;
    purchase_date: string | null;
    currency: string;
  }): Promise<boolean> => {
    try {
      if (settings) {
        const { error } = await supabase
          .from('property_settings')
          .update(data)
          .eq('id', settings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('property_settings')
          .insert([{ ...data, villa_id: 'villa-1' }]);
        if (error) throw error;
      }
      await fetchSettings();
      return true;
    } catch (e: unknown) {
      console.error('Save settings error:', e);
      return false;
    }
  };

  return { settings, loading, saveSettings, refetch: fetchSettings };
}
