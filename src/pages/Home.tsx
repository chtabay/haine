import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Indicator } from '../types';
import { fetchIndicators } from '../lib/storage';

export default function Home() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchIndicators()
      .then(setIndicators)
      .catch((e) => setError(e.message ?? 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">
            Visualisateur d'Indicateurs 3D
          </h1>
          <p className="mt-2 text-lg text-slate-500">
            Gérez et visualisez vos données sur trois axes
          </p>
        </header>

        <nav className="mb-8 flex justify-end">
          <Link
            to="/admin"
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            + Nouvel indicateur
          </Link>
        </nav>

        {loading ? (
          <div className="py-20 text-center text-slate-400">Chargement…</div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 py-12 text-center text-red-600">
            {error}
          </div>
        ) : indicators.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
            <p className="mb-4">Aucun indicateur créé pour le moment.</p>
            <Link
              to="/admin"
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
            >
              Créer le premier indicateur
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6">
            {indicators.map((indicator) => (
              <div
                key={indicator.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <h3 className="mb-4 text-lg font-semibold text-slate-900">{indicator.title}</h3>
                <div className="mb-5 flex-1 space-y-1 text-sm text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-700">X :</span> {indicator.axisX.label}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Y :</span> {indicator.axisY.label}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Z :</span> {indicator.axisZ.label}
                  </p>
                  <p className="pt-2 text-slate-400">
                    {indicator.data.length} point{indicator.data.length > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/indicateur/${indicator.id}`}
                    className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-center text-sm font-medium text-white transition hover:bg-emerald-600"
                  >
                    Voir
                  </Link>
                  <Link
                    to={`/admin?edit=${indicator.id}`}
                    className="flex-1 rounded-lg bg-amber-500 px-3 py-2 text-center text-sm font-medium text-white transition hover:bg-amber-600"
                  >
                    Modifier
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
