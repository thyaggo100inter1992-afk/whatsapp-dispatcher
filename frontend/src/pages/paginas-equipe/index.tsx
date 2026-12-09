import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { FaPlus, FaIdCard, FaMousePointer, FaExternalLinkAlt, FaTrash, FaEdit } from 'react-icons/fa';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

export default function PaginasEquipeIndex() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/bio-pages');
      setItems(res.data.data || []);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Não foi possível carregar as páginas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    load();
  }, [authLoading, isAuthenticated, load]);

  const remove = async (id: number, name: string) => {
    if (!confirm(`Excluir a página "${name}"?`)) return;
    try {
      await api.delete(`/bio-pages/${id}`);
      load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao excluir');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Carregando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-6">
      <Head><title>Páginas da Equipe</title></Head>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <button type="button" onClick={() => router.push('/')} className="text-white/60 hover:text-white mb-3">
              ← Voltar ao menu
            </button>
            <h1 className="text-4xl font-black flex items-center gap-3">
              <FaIdCard className="text-emerald-400" /> Páginas da Equipe
            </h1>
            <p className="text-white/60 mt-2">
              Links personalizados por funcionário, com domínio do sistema, cliques e WhatsApp com mensagem pronta.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/paginas-equipe/criar')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-black"
          >
            <FaPlus /> Nova página
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-200">{error}</div>
        ) : null}

        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="text-white/60 text-sm font-bold">PÁGINAS</div>
            <div className="text-3xl font-black mt-1">{items.length}</div>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
            <div className="text-emerald-300 text-sm font-bold">CLIQUES</div>
            <div className="text-3xl font-black text-emerald-300 mt-1">
              {items.reduce((s, i) => s + (i.clicks_count || 0), 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-5">
            <div className="text-sky-300 text-sm font-bold">ATIVAS</div>
            <div className="text-3xl font-black text-sky-300 mt-1">
              {items.filter((i) => i.is_active).length}
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-16 text-center">
            <p className="text-xl text-white/70 mb-6">Nenhuma página criada ainda</p>
            <button
              type="button"
              onClick={() => router.push('/paginas-equipe/criar')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-black"
            >
              <FaPlus /> Criar primeira página
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="rounded-2xl border border-white/10 bg-white/5 p-5 flex flex-wrap gap-4 items-center justify-between">
                <div className="min-w-0">
                  <div className="text-xl font-black truncate">{item.name}</div>
                  <div className="text-sm text-white/60 mt-1">{item.domain_label} · /p/{item.slug}</div>
                  <a href={item.public_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-emerald-300 text-sm mt-2 font-mono break-all">
                    <FaExternalLinkAlt className="shrink-0" /> {item.public_url}
                  </a>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="px-3 py-2 rounded-xl bg-slate-950/50 border border-white/10 text-sm font-bold flex items-center gap-2">
                    <FaMousePointer className="text-emerald-300" /> {item.clicks_count || 0} cliques
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push(`/paginas-equipe/${item.id}`)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 font-bold"
                  >
                    <FaEdit /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id, item.name)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/20 border border-red-400/40 font-bold"
                  >
                    <FaTrash /> Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
