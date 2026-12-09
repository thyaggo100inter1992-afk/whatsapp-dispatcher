import React, { useState } from 'react';
import { FaFacebook, FaInstagram, FaShareAlt, FaTimes } from 'react-icons/fa';
import { buildFileUrl } from '@/utils/urlHelpers';

function img(url?: string) {
  return buildFileUrl(url || '') || url || '';
}

export type BioBlock = {
  id: string;
  type: 'button' | 'image' | 'logo_card';
  label?: string;
  action?: 'whatsapp' | 'link' | 'file' | 'url' | 'image';
  phone?: string;
  message?: string;
  url?: string;
  image_url?: string;
  title?: string;
  title_accent?: string;
};

export type BioContent = {
  profile_photo?: string;
  display_name?: string;
  title?: string;
  facebook_url?: string;
  instagram_url?: string;
  background_color?: string;
  button_color?: string;
  blocks?: BioBlock[];
};

type Props = {
  content: BioContent;
  onBlockClick?: (block: BioBlock) => void;
  interactive?: boolean;
};

export default function BioPagePreview({ content, onBlockClick, interactive = false }: Props) {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const bg = content.background_color || '#0b1b3a';
  const btn = content.button_color || '#14532d';
  const blocks = content.blocks || [];

  const handleBlock = (block: BioBlock) => {
    if (onBlockClick) {
      onBlockClick(block);
      return;
    }
    if (!interactive) return;
    if (block.type === 'button' && block.action === 'image' && block.image_url) {
      setLightbox(img(block.image_url));
    } else if ((block.type === 'image' || block.type === 'logo_card') && block.image_url) {
      setLightbox(img(block.image_url));
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[390px]">
      <div
        className="rounded-[2rem] overflow-hidden shadow-2xl border border-white/10 min-h-[680px]"
        style={{ background: bg }}
      >
        <div className="px-5 pt-6 pb-10">
          <div className="flex justify-end mb-2">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80">
              <FaShareAlt className="text-sm" />
            </div>
          </div>

          <div className="flex flex-col items-center text-center mb-5">
            <div className="w-28 h-28 rounded-full overflow-hidden border-[3px] border-emerald-400/80 shadow-lg bg-white/10 mb-4">
              {content.profile_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img(content.profile_photo)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/40 text-xs">Foto</div>
              )}
            </div>
            <h1 className="text-white text-2xl font-black tracking-wide uppercase">
              {content.display_name || 'NOME'}
            </h1>
            <p className="text-white/85 text-sm font-semibold tracking-wider uppercase mt-1">
              {content.title || 'TÍTULO'}
            </p>

            <div className="flex items-center gap-3 mt-4">
              {content.facebook_url ? (
                <a
                  href={interactive ? content.facebook_url : undefined}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => !interactive && e.preventDefault()}
                  className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center text-white"
                >
                  <FaFacebook />
                </a>
              ) : (
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/40">
                  <FaFacebook />
                </div>
              )}
              {content.instagram_url ? (
                <a
                  href={interactive ? content.instagram_url : undefined}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => !interactive && e.preventDefault()}
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 via-pink-500 to-purple-600 flex items-center justify-center text-white"
                >
                  <FaInstagram />
                </a>
              ) : (
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white/40">
                  <FaInstagram />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {blocks.map((block) => {
              if (block.type === 'button') {
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => handleBlock(block)}
                    className="w-full rounded-full py-3.5 px-4 text-white font-bold text-base shadow-lg border border-black/20"
                    style={{ background: btn }}
                  >
                    {block.label || 'Botão'}
                  </button>
                );
              }

              if (block.type === 'logo_card') {
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => handleBlock(block)}
                    className="w-full rounded-2xl bg-white p-4 text-left shadow-lg"
                  >
                    <div className="text-center font-black text-lg mb-3">
                      <span className="text-slate-900">{block.title || 'TÍTULO'}</span>{' '}
                      <span className="text-sky-500">{block.title_accent || ''}</span>
                    </div>
                    {block.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img(block.image_url)} alt="" className="w-full rounded-xl object-contain max-h-56" />
                    ) : (
                      <div className="h-36 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-sm">
                        Imagem dos bancos / logos
                      </div>
                    )}
                  </button>
                );
              }

              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => handleBlock(block)}
                  className="w-full rounded-2xl overflow-hidden bg-black/40 border border-white/10"
                >
                  {block.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img(block.image_url)} alt={block.label || ''} className="w-full object-contain" />
                  ) : (
                    <div className="h-24 flex items-center justify-center text-white/40 text-sm">
                      {block.label || 'Imagem'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {lightbox ? (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <button type="button" className="absolute top-4 right-4 text-white text-2xl" onClick={() => setLightbox(null)}>
            <FaTimes />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] rounded-xl" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </div>
  );
}
