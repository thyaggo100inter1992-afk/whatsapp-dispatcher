import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import BioPageEditor from '@/components/bio/BioPageEditor';
import { BioContent } from '@/components/bio/BioPagePreview';

export default function CriarPaginaEquipe() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [domains, setDomains] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [defaults, setDefaults] = useState<Record<string, BioContent>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    api.get('/bio-pages/meta')
      .then((res) => {
        setDomains(res.data.data.selector || []);
        setTemplates(res.data.data.templates || []);
        setDefaults(res.data.data.defaults || {});
        setReady(true);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Erro ao carregar metadados');
        setReady(true);
      });
  }, [authLoading, isAuthenticated]);

  if (authLoading || !ready) {
    return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">Carregando...</div>;
  }

  return (
    <>
      <Head><title>Nova página da equipe</title></Head>
      <BioPageEditor
        title="Nova página da equipe"
        subtitle="Escolha o domínio, personalize e veja a prévia ao lado"
        domains={domains}
        templates={templates}
        defaults={defaults}
        initialContent={defaults.nettcred}
        initialTemplateKey="nettcred"
        initialDomainId={domains[0] ? String(domains[0].id) : 'system'}
        saving={saving}
        error={error}
        onBack={() => router.push('/paginas-equipe')}
        onSave={async (payload) => {
          setSaving(true);
          setError('');
          try {
            const res = await api.post('/bio-pages', payload);
            router.push(`/paginas-equipe/${res.data.data.id}`);
          } catch (err: any) {
            setError(err.response?.data?.message || 'Não foi possível criar a página');
            setSaving(false);
          }
        }}
      />
    </>
  );
}
