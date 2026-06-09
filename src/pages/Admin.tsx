import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Axis, DataPoint, Indicator } from '../types';
import { fetchIndicators, upsertIndicator, deleteIndicatorById } from '../lib/storage';
import { useAuth } from '../lib/auth';

type AxisForm = Required<Axis>;
interface IndicatorForm {
  id: string;
  title: string;
  axisX: AxisForm;
  axisY: AxisForm;
  axisZ: AxisForm;
}

const emptyAxis = (): AxisForm => ({
  label: '',
  min: -10,
  max: 10,
  labelNegative: '',
  labelPositive: '',
});

const emptyIndicatorForm = (): IndicatorForm => ({
  id: '',
  title: '',
  axisX: emptyAxis(),
  axisY: emptyAxis(),
  axisZ: emptyAxis(),
});

const emptyPoint = (): DataPoint => ({ label: '', x: 5, y: 5, z: 5, color: '#3b82f6' });

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export default function Admin() {
  const [searchParams] = useSearchParams();
  const { email, isEditor, loading: authLoading, signInWithGoogle, signOut } = useAuth();

  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [editingIndicator, setEditingIndicator] = useState<Indicator | null>(null);
  const [showIndicatorForm, setShowIndicatorForm] = useState(false);
  const [showPointForm, setShowPointForm] = useState(false);
  const [indicatorForm, setIndicatorForm] = useState<IndicatorForm>(emptyIndicatorForm);
  const [pointForm, setPointForm] = useState<DataPoint>(emptyPoint);
  const [editingPointIndex, setEditingPointIndex] = useState(-1);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Administration - Visualisateur 3D';
    fetchIndicators().then((list) => {
      setIndicators(list);
      const editId = searchParams.get('edit');
      if (editId) {
        const found = list.find((i) => i.id === editId);
        if (found) startEditIndicator(found);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRlsError = (e: unknown) =>
    setActionError(
      isEditor
        ? `Échec de l'enregistrement : ${(e as Error).message}`
        : "Action réservée aux éditeurs. Connecte-toi avec un compte autorisé.",
    );

  // --- Indicateurs ---
  function startNewIndicator() {
    setEditingIndicator(null);
    setIndicatorForm(emptyIndicatorForm());
    setShowIndicatorForm(true);
  }

  function startEditIndicator(indicator: Indicator) {
    setEditingIndicator({ ...indicator, data: [...indicator.data] });
    const toForm = (a: Axis): AxisForm => ({
      label: a.label,
      min: a.min ?? -10,
      max: a.max ?? 10,
      labelNegative: a.labelNegative ?? '',
      labelPositive: a.labelPositive ?? '',
    });
    setIndicatorForm({
      id: indicator.id,
      title: indicator.title,
      axisX: toForm(indicator.axisX),
      axisY: toForm(indicator.axisY),
      axisZ: toForm(indicator.axisZ),
    });
    setShowIndicatorForm(true);
  }

  async function saveIndicator() {
    const axisFrom = (a: AxisForm): Axis => ({
      label: a.label,
      min: -10,
      max: 10,
      labelNegative: a.labelNegative,
      labelPositive: a.labelPositive,
    });
    const newIndicator: Indicator = {
      id: indicatorForm.id,
      title: indicatorForm.title,
      axisX: axisFrom(indicatorForm.axisX),
      axisY: axisFrom(indicatorForm.axisY),
      axisZ: axisFrom(indicatorForm.axisZ),
      data: editingIndicator?.data ?? [],
    };

    if (!newIndicator.id || !newIndicator.title) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }
    if (!editingIndicator && indicators.some((i) => i.id === newIndicator.id)) {
      alert('Un indicateur avec cet ID existe déjà');
      return;
    }

    try {
      await upsertIndicator(newIndicator);
      setIndicators((list) =>
        list.some((i) => i.id === newIndicator.id)
          ? list.map((i) => (i.id === newIndicator.id ? newIndicator : i))
          : [...list, newIndicator],
      );
      setEditingIndicator(newIndicator);
      setShowIndicatorForm(false);
      setActionError(null);
    } catch (e) {
      onRlsError(e);
    }
  }

  async function deleteIndicator(indicator: Indicator) {
    if (!confirm(`Supprimer l'indicateur "${indicator.title}" ?`)) return;
    try {
      await deleteIndicatorById(indicator.id);
      setIndicators((list) => list.filter((i) => i.id !== indicator.id));
      if (editingIndicator?.id === indicator.id) setEditingIndicator(null);
      setActionError(null);
    } catch (e) {
      onRlsError(e);
    }
  }

  // --- Points ---
  function startNewPoint() {
    setPointForm(emptyPoint());
    setEditingPointIndex(-1);
    setShowPointForm(true);
  }

  function startEditPoint(point: DataPoint, index: number) {
    setPointForm({ ...point });
    setEditingPointIndex(index);
    setShowPointForm(true);
  }

  async function savePoint() {
    if (!editingIndicator) return;
    const data = [...editingIndicator.data];
    if (editingPointIndex >= 0) data[editingPointIndex] = { ...pointForm };
    else data.push({ ...pointForm });
    if (await syncIndicatorData(data)) setShowPointForm(false);
  }

  async function deletePoint(index: number) {
    if (!editingIndicator) return;
    if (!confirm('Supprimer ce point ?')) return;
    await syncIndicatorData(editingIndicator.data.filter((_, i) => i !== index));
  }

  async function syncIndicatorData(data: DataPoint[]): Promise<boolean> {
    if (!editingIndicator) return false;
    const updated = { ...editingIndicator, data };
    try {
      await upsertIndicator(updated);
      setEditingIndicator(updated);
      setIndicators((list) => list.map((i) => (i.id === updated.id ? updated : i)));
      setActionError(null);
      return true;
    } catch (e) {
      onRlsError(e);
      return false;
    }
  }

  // --- Helpers de formulaire ---
  const setTitle = (title: string) =>
    setIndicatorForm((f) => ({ ...f, title, id: editingIndicator ? f.id : slugify(title) }));

  const setAxis = (axis: 'axisX' | 'axisY' | 'axisZ', field: keyof AxisForm, value: string) =>
    setIndicatorForm((f) => ({ ...f, [axis]: { ...f[axis], [field]: value } }));

  const input =
    'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  const canEdit = isEditor;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1400px] px-6 py-8">
        <nav className="mb-4">
          <Link to="/" className="text-blue-600 hover:underline">
            ← Retour aux indicateurs
          </Link>
        </nav>

        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-slate-900">Administration des Indicateurs</h1>
          {/* Barre d'authentification */}
          <div className="flex items-center gap-3 text-sm">
            {authLoading ? (
              <span className="text-slate-400">…</span>
            ) : email ? (
              <>
                <span className="text-slate-600">
                  {email}{' '}
                  {isEditor ? (
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-medium text-emerald-700">
                      éditeur
                    </span>
                  ) : (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700">
                      non autorisé
                    </span>
                  )}
                </span>
                <button onClick={signOut} className="text-blue-600 hover:underline">
                  Se déconnecter
                </button>
              </>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Se connecter avec Google
              </button>
            )}
          </div>
        </header>

        {!authLoading && !canEdit && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {email
              ? 'Ton compte n’est pas dans la liste des éditeurs : consultation seule.'
              : 'Connecte-toi avec un compte éditeur pour créer ou modifier des indicateurs.'}
          </div>
        )}

        {actionError && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}

        <div className="grid min-h-[600px] grid-cols-1 gap-8 lg:grid-cols-[300px_1fr]">
          {/* Liste des indicateurs */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <h2 className="font-semibold text-slate-900">Indicateurs</h2>
              {canEdit && (
                <button
                  onClick={startNewIndicator}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  + Nouveau
                </button>
              )}
            </div>
            <div className="max-h-[500px] overflow-y-auto">
              {indicators.map((indicator) => (
                <div
                  key={indicator.id}
                  className={`border-b border-slate-100 p-4 transition ${
                    editingIndicator?.id === indicator.id ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <h3 className="text-sm font-semibold text-slate-900">{indicator.title}</h3>
                  <span className="text-xs text-slate-500">{indicator.data.length} points</span>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => startEditIndicator(indicator)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                    >
                      {canEdit ? 'Éditer' : 'Voir'}
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => deleteIndicator(indicator)}
                        className="rounded bg-red-500 px-2 py-1 text-xs text-white hover:bg-red-600"
                      >
                        Suppr.
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Panneau d'édition */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            {showIndicatorForm && canEdit ? (
              <div>
                <h3 className="mb-6 text-lg font-semibold text-slate-900">
                  {editingIndicator ? 'Modifier' : 'Créer'} un indicateur
                </h3>

                <div className="mb-4">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Titre</label>
                  <input
                    className={input}
                    value={indicatorForm.title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Analyse produit 2024"
                  />
                </div>

                <div className="mb-4">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    ID (généré automatiquement)
                  </label>
                  <input
                    className={`${input} ${editingIndicator ? 'bg-slate-100' : ''}`}
                    value={indicatorForm.id}
                    readOnly={!!editingIndicator}
                    onChange={(e) => setIndicatorForm((f) => ({ ...f, id: e.target.value }))}
                  />
                </div>

                <div className="my-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {(['axisX', 'axisY', 'axisZ'] as const).map((axis, i) => (
                    <div key={axis} className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-slate-700">
                        Axe {['X', 'Y', 'Z'][i]}
                      </label>
                      <input
                        className={input}
                        value={indicatorForm[axis].label}
                        onChange={(e) => setAxis(axis, 'label', e.target.value)}
                        placeholder={['Ex: Coût', 'Ex: Qualité', 'Ex: Rapidité'][i]}
                      />
                      <input
                        className={`${input} bg-slate-50 text-xs`}
                        value={indicatorForm[axis].labelNegative}
                        onChange={(e) => setAxis(axis, 'labelNegative', e.target.value)}
                        placeholder="Label négatif"
                      />
                      <input
                        className={`${input} bg-slate-50 text-xs`}
                        value={indicatorForm[axis].labelPositive}
                        onChange={(e) => setAxis(axis, 'labelPositive', e.target.value)}
                        placeholder="Label positif"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex gap-2">
                  <button
                    onClick={saveIndicator}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    Sauvegarder
                  </button>
                  <button
                    onClick={() => setShowIndicatorForm(false)}
                    className="rounded-md border border-slate-300 px-4 py-2 text-sm transition hover:bg-slate-100"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : editingIndicator ? (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">{editingIndicator.title}</h3>
                  <div className="flex gap-2">
                    {canEdit && (
                      <button
                        onClick={() => startEditIndicator(editingIndicator)}
                        className="rounded border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                      >
                        Modifier
                      </button>
                    )}
                    <Link
                      to={`/indicateur/${editingIndicator.id}`}
                      className="rounded bg-emerald-500 px-3 py-1.5 text-sm text-white hover:bg-emerald-600"
                    >
                      Voir
                    </Link>
                  </div>
                </div>

                <div className="mb-6 flex flex-wrap gap-4 rounded-md bg-slate-50 p-4 text-sm">
                  <span>
                    <strong>X :</strong> {editingIndicator.axisX.label}
                  </span>
                  <span>
                    <strong>Y :</strong> {editingIndicator.axisY.label}
                  </span>
                  <span>
                    <strong>Z :</strong> {editingIndicator.axisZ.label}
                  </span>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-semibold text-slate-900">Points de données</h4>
                    {canEdit && (
                      <button
                        onClick={startNewPoint}
                        className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        + Ajouter
                      </button>
                    )}
                  </div>

                  {editingIndicator.data.length === 0 ? (
                    <p className="py-8 text-center text-slate-500">Aucun point ajouté.</p>
                  ) : (
                    <div className="max-h-[300px] space-y-2 overflow-y-auto">
                      {editingIndicator.data.map((point, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-md border border-slate-100 p-3"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-3 w-3 rounded-full"
                              style={{ backgroundColor: point.color }}
                            />
                            <span className="text-sm font-medium">{point.label}</span>
                            <span className="text-xs text-slate-400">
                              ({point.x}, {point.y}, {point.z})
                            </span>
                          </div>
                          {canEdit && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => startEditPoint(point, index)}
                                className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                              >
                                Éditer
                              </button>
                              <button
                                onClick={() => deletePoint(index)}
                                className="rounded bg-red-500 px-2 py-1 text-xs text-white hover:bg-red-600"
                              >
                                Suppr.
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500">
                <p>Sélectionnez un indicateur{canEdit ? ' pour l’éditer ou créez-en un nouveau' : ''}.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal point */}
      {showPointForm && canEdit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowPointForm(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowPointForm(false)}
          role="dialog"
          tabIndex={-1}
        >
          <div
            className="w-[500px] max-w-[90vw] rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="document"
          >
            <h3 className="mb-6 text-lg font-semibold text-slate-900">
              {editingPointIndex >= 0 ? 'Modifier' : 'Ajouter'} un point
            </h3>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-slate-700">Nom</label>
              <input
                className={input}
                value={pointForm.label}
                onChange={(e) => setPointForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Ex: Produit A"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              {(['x', 'y', 'z'] as const).map((axis, i) => (
                <div key={axis}>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    {editingIndicator?.[(['axisX', 'axisY', 'axisZ'] as const)[i]].label ||
                      axis.toUpperCase()}
                  </label>
                  <input
                    type="number"
                    className={input}
                    value={pointForm[axis]}
                    min={-10}
                    max={10}
                    step={0.1}
                    onChange={(e) => setPointForm((p) => ({ ...p, [axis]: Number(e.target.value) }))}
                  />
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium text-slate-700">Couleur</label>
              <input
                type="color"
                className="h-10 w-20 cursor-pointer rounded border border-slate-300"
                value={pointForm.color}
                onChange={(e) => setPointForm((p) => ({ ...p, color: e.target.value }))}
              />
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={savePoint}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Sauvegarder
              </button>
              <button
                onClick={() => setShowPointForm(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
