import React, { useCallback, useState } from 'react';
import Head from 'next/head';
import { GetServerSideProps } from 'next';
import BioPagePreview, { BioBlock, BioContent } from '@/components/bio/BioPagePreview';
import { buildFileUrl } from '@/utils/urlHelpers';

type Props = {
  slug: string;
  content: BioContent | null;
  name: string;
  error: string | null;
};

function apiBase() {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
}

function openBlockLocally(block: BioBlock) {
  if (block.action === 'whatsapp' && block.phone) {
    const text = block.message ? `?text=${encodeURIComponent(block.message)}` : '';
    window.location.href = `https://wa.me/${String(block.phone).replace(/\D/g, '')}${text}`;
    return;
  }
  if ((block.action === 'link' || block.action === 'url' || block.action === 'file') && block.url) {
    const target = block.action === 'link' ? block.url : (buildFileUrl(block.url) || block.url);
    window.location.href = target;
    return;
  }
  if (block.image_url) {
    window.open(buildFileUrl(block.image_url) || block.image_url, '_blank');
  }
}

export default function PublicBioPage({ slug, content, name, error }: Props) {
  const [lightbox, setLightbox] = useState<string | null>(null);

  const onBlockClick = useCallback(async (block: BioBlock) => {
    // Abre na hora (não depende da API) e registra o clique em paralelo
    if (block.action === 'image' && block.image_url) {
      setLightbox(buildFileUrl(block.image_url) || block.image_url);
    } else {
      openBlockLocally(block);
    }

    try {
      const host = typeof window !== 'undefined' ? window.location.host : '';
      await fetch(`${apiBase()}/public/bio-pages/${encodeURIComponent(slug)}/click?host=${encodeURIComponent(host)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Page-Host': host,
        },
        body: JSON.stringify({ block_id: block.id }),
      });
    } catch {
      // clique já foi aberto localmente
    }
  }, [slug]);

  if (error || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0b1b3a', color: '#fff' }}>
        <div className="text-center">
          <h1 className="text-2xl font-black mb-2">Página não encontrada</h1>
          <p className="opacity-70">{error || 'Link inválido'}</p>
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
      {lightbox ? (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] rounded-xl" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const slug = String(ctx.params?.slug || '');
  const host = String(ctx.req.headers['x-forwarded-host'] || ctx.req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');

  try {
    const url = `${apiBase()}/public/bio-pages/${encodeURIComponent(slug)}?host=${encodeURIComponent(host)}`;
    const res = await fetch(url, {
      headers: {
        'X-Page-Host': host,
        'X-Forwarded-Host': host,
      },
      cache: 'no-store',
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success) {
      return {
        props: {
          slug,
          content: null,
          name: 'Página',
          error: json?.message || 'Página não encontrada',
        },
      };
    }
    return {
      props: {
        slug,
        content: json.data.content || {},
        name: json.data.content?.display_name || json.data.name || 'Página',
        error: null,
      },
    };
  } catch (err: any) {
    return {
      props: {
        slug,
        content: null,
        name: 'Página',
        error: err?.message || 'Falha ao carregar a página',
      },
    };
  }
};
