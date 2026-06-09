import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Indicator } from '../types';
import { fetchIndicator } from '../lib/storage';
import ThreeAxisChart from '../components/ThreeAxisChart';

export default function Viewer() {
  const { slug } = useParams();
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchIndicator(slug ?? '')
      .then(setIndicator)
      .catch(() => setIndicator(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    document.title = indicator
      ? `${indicator.title} - Visualisateur 3D`
      : 'Indicateur - Visualisateur 3D';
  }, [indicator]);

  return (
    <div className="mx-auto flex h-screen max-w-7xl flex-col p-4">
      <nav className="mb-4 flex shrink-0 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <Link
          to="/"
          className="rounded-md border border-slate-200 bg-white px-4 py-2 font-medium text-blue-600 transition hover:bg-blue-600 hover:text-white"
        >
          ← Retour aux indicateurs
        </Link>
        {indicator && (
          <Link
            to={`/admin?edit=${indicator.id}`}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 font-medium text-blue-600 transition hover:bg-blue-600 hover:text-white"
          >
            Modifier cet indicateur
          </Link>
        )}
      </nav>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-slate-400">Chargement…</div>
      ) : indicator ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="shrink-0 border-b border-slate-100 bg-slate-50 px-4 py-3">
            <h2 className="text-lg font-semibold text-slate-900">{indicator.title}</h2>
          </div>

          <div className="min-h-0 flex-1">
            <ThreeAxisChart indicator={indicator} />
          </div>

          <div className="max-h-32 shrink-0 overflow-y-auto border-t border-slate-100 bg-slate-50 px-4 py-3">
            <p className="mb-2 text-xs italic text-slate-400">
              🖱️ Clic gauche : rotation | Molette : zoom | Clic droit : déplacement
            </p>
            <div className="space-y-1">
              {indicator.data.map((point, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: point.color }}
                  />
                  <span>{point.label}</span>
                  <span className="text-xs text-slate-400">
                    ({point.x}, {point.y}, {point.z})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="py-20 text-center">
          <h2 className="mb-4 text-2xl font-semibold text-red-500">Indicateur introuvable</h2>
          <p className="mb-6 text-slate-500">L'indicateur avec l'ID « {slug} » n'existe pas.</p>
          <Link
            to="/"
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
          >
            Retour à l'accueil
          </Link>
        </div>
      )}
    </div>
  );
}
