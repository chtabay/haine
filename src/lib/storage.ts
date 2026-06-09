import type { Indicator } from '../types';
import { supabase } from './supabase';

// Couche d'accès aux indicateurs (Supabase). La table stocke les axes en snake_case
// (axis_x/y/z) ; on convertit vers/depuis le type Indicator (axisX/Y/Z).

interface Row {
  id: string;
  title: string;
  axis_x: Indicator['axisX'];
  axis_y: Indicator['axisY'];
  axis_z: Indicator['axisZ'];
  data: Indicator['data'];
}

const rowToIndicator = (r: Row): Indicator => ({
  id: r.id,
  title: r.title,
  axisX: r.axis_x,
  axisY: r.axis_y,
  axisZ: r.axis_z,
  data: r.data ?? [],
});

const indicatorToRow = (i: Indicator): Row => ({
  id: i.id,
  title: i.title,
  axis_x: i.axisX,
  axis_y: i.axisY,
  axis_z: i.axisZ,
  data: i.data,
});

/** Charge tous les indicateurs (lecture publique). */
export async function fetchIndicators(): Promise<Indicator[]> {
  const { data, error } = await supabase
    .from('viz3d_indicators')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data as Row[]).map(rowToIndicator);
}

/** Charge un indicateur par id, ou null s'il n'existe pas. */
export async function fetchIndicator(id: string): Promise<Indicator | null> {
  const { data, error } = await supabase
    .from('viz3d_indicators')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToIndicator(data as Row) : null;
}

/** Crée ou met à jour un indicateur (réservé aux éditeurs via RLS). */
export async function upsertIndicator(indicator: Indicator): Promise<void> {
  const { error } = await supabase.from('viz3d_indicators').upsert(indicatorToRow(indicator));
  if (error) throw error;
}

/** Supprime un indicateur (réservé aux éditeurs via RLS). */
export async function deleteIndicatorById(id: string): Promise<void> {
  const { error } = await supabase.from('viz3d_indicators').delete().eq('id', id);
  if (error) throw error;
}
