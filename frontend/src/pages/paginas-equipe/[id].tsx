import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import BioPageEditor from '@/components/bio/BioPageEditor';
import { BioContent } from '@/components/bio/BioPagePreview';
import { FaMousePointer } from 'react-icons/fa';

export default function EditarPaginaEquipe() {
  const router = useRouter();
  const { id } = router.query;
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [domains, setDomains] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [defaults, setDefaults] = useState<Record<string, BioContent>>({});
  const [page, setPage] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !id) return;
    Promise.all([
      api.get('/bio-pages/meta'),
      api.get(`/bio-pages/${id}`),
      api.get(`/bio-pages/${id}/stats`).catch(() => ({ data: { data: null } })),
    ])
      .then(([meta, pageRes, statsRes]) => {
        setDomains(meta.data.data.selector || []);
        setTemplates(meta.data.data.templates || []);
        setDefaults(meta.data.data.defaults || {});
        setPage(pageRes.data.data);
        setStats(statsRes.data.data);
        setReady(true);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Erro ao carregar página');
        setReady(true);
      });
  }, [authLoading, isAuthenticated, id]);

  if (authLoading || !ready) {
    return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">Carregando...</div>;
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <p className="mb-4">{error || 'Página não encontrada'}</p>
          <button type="button" onClick={() => router.push('/paginas-equipe')} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold">
            Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head><title>Editar {page.name}</title></Head>
      {stats ? (
        <div className="bg-slate-950 text-white px-4 pt-4">
          <div className="max-w-[1500px] mx-auto">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 inline-flex items-center gap-3">
              <FaMousePointer className="text-emerald-300" />
              <span className="font-bold">{stats.total_clicks || 0} cliques</span>
              {Array.isArray(stats.by_block) && stats.by_block.length > 0 ? (
                <span className="text-sm text-white/60">
                  · Top: {stats.by_block[0].label} ({stats.by_block[0].clicks})
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      <BioPageEditor
        title={`Editar: ${page.name}`}
        subtitle="Prévia fixa do lado enquanto você customiza"
        domains={domains}
        templates={templates}
        defaults={defaults}
        initialName={page.name}
        initialSlug={page.slug}
        initialDomainId={page.domain_id || 'system'}
        initialTemplateKey={page.template_key || 'nettcred'}
        initialContent={page.content}
        publicUrl={page.public_url}
        saving={saving}
        error={error}
        onBack={() => router.push('/paginas-equipe')}
        onSave={async (payload) => {
          setSaving(true);
          setError('');
          try {
            const res = await api.put(`/bio-pages/${page.id}`, payload);
            setPage(res.data.data);
            setSaving(false);
          } catch (err: any) {
            setError(err.response?.data?.message || 'Não foi possível salvar');
            setSaving(false);
          }
        }}
      />
    </>
  );
}
