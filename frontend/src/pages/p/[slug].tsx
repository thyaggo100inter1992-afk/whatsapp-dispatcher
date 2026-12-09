import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import BioPagePreview, { BioBlock, BioContent } from '@/components/bio/BioPagePreview';

function apiBase() {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
}

export default function PublicBioPage() {
  const router = useRouter();
  const slug = String(router.query.slug || '');
  const [content, setContent] = useState<BioContent | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`${apiBase()}/public/bio-pages/${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Página não encontrada');
        }
        setContent(json.data.content || {});
        setName(json.data.content?.display_name || json.data.name || 'Página');
        setError('');
      })
      .catch((err) => {
        setError(err.message || 'Página não encontrada');
        setContent(null);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const onBlockClick = useCallback(async (block: BioBlock) => {
    try {
      const res = await fetch(`${apiBase()}/public/bio-pages/${encodeURIComponent(slug)}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ block_id: block.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.data?.redirect_url) {
        window.location.href = json.data.redirect_url;
        return;
      }
      if (json?.data?.image_url) {
        window.open(json.data.image_url, '_blank');
      }
    } catch {
      if (block.action === 'whatsapp' && block.phone) {
        const text = block.message ? `?text=${encodeURIComponent(block.message)}` : '';
        window.location.href = `https://wa.me/${String(block.phone).replace(/\D/g, '')}${text}`;
      } else if (block.action === 'url' && block.url) {
        window.location.href = block.url;
      } else if (block.image_url) {
        window.open(block.image_url, '_blank');
      }
    }
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0b1b3a', color: '#fff' }}>
        Carregando...
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0b1b3a', color: '#fff' }}>
        <div className="text-center">
          <h1 className="text-2xl font-black mb-2">Página não encontrada</h1>
          <p className="opacity-70">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{name}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="robots" content="noindex" />
      </Head>
      <div
        className="min-h-screen py-6 px-3"
        style={{ background: content.background_color || '#0b1b3a' }}
      >
        <BioPagePreview content={content} interactive onBlockClick={onBlockClick} />
      </div>
    </>
  );
}
