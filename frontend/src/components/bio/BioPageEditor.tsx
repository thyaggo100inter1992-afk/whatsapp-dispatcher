import React, { useMemo, useRef, useState } from 'react';
import {
  FaArrowLeft, FaPlus, FaTrash, FaImage, FaWhatsapp, FaLink, FaSave, FaGripVertical,
} from 'react-icons/fa';
import api from '@/services/api';
import { buildFileUrl } from '@/utils/urlHelpers';
import BioPagePreview, { BioBlock, BioContent } from './BioPagePreview';

type DomainOption = {
  id: string | number;
  host: string;
  label: string;
  is_system?: boolean;
};

type Props = {
  title: string;
  subtitle?: string;
  initialName?: string;
  initialSlug?: string;
  initialDomainId?: string;
  initialTemplateKey?: string;
  initialContent?: BioContent;
  domains: DomainOption[];
  templates?: { key: string; label: string; description: string }[];
  defaults?: Record<string, BioContent>;
  publicUrl?: string;
  saving?: boolean;
  error?: string;
  onBack: () => void;
  onSave: (payload: {
    name: string;
    slug: string;
    domain_id: string | number | null;
    template_key: string;
    content: BioContent;
  }) => Promise<void> | void;
};

function uid(prefix = 'b') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function slugify(value: string) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const res = await api.post('/upload/media', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const url = res.data?.url || res.data?.data?.url;
  if (!url) throw new Error('Upload sem URL de retorno');
  return buildFileUrl(url) || url;
}

export default function BioPageEditor({
  title,
  subtitle,
  initialName = '',
  initialSlug = '',
  initialDomainId = 'system',
  initialTemplateKey = 'nettcred',
  initialContent,
  domains,
  templates = [],
  defaults = {},
  publicUrl,
  saving,
  error,
  onBack,
  onSave,
}: Props) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  const [domainId, setDomainId] = useState(String(initialDomainId || 'system'));
  const [templateKey, setTemplateKey] = useState(initialTemplateKey || 'nettcred');
  const [content, setContent] = useState<BioContent>(
    initialContent || defaults.nettcred || {
      display_name: '',
      title: '',
      blocks: [],
      background_color: '#0b1b3a',
      button_color: '#14532d',
    }
  );
  const [uploading, setUploading] = useState<string | null>(null);
  const [localError, setLocalError] = useState('');
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const selectedDomain = domains.find((d) => String(d.id) === String(domainId));
  const previewUrl = useMemo(() => {
    if (!selectedDomain) return '';
    const host = selectedDomain.host.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    const s = slugify(slug || name) || 'seu-link';
    return `https://${host}/p/${s}`;
  }, [selectedDomain, slug, name]);

  const patchContent = (partial: Partial<BioContent>) => setContent((c) => ({ ...c, ...partial }));

  const updateBlock = (id: string, partial: Partial<BioBlock>) => {
    setContent((c) => ({
      ...c,
      blocks: (c.blocks || []).map((b) => (b.id === id ? { ...b, ...partial } : b)),
    }));
  };

  const removeBlock = (id: string) => {
    setContent((c) => ({ ...c, blocks: (c.blocks || []).filter((b) => b.id !== id) }));
  };

  const addBlock = (type: BioBlock['type']) => {
    const base: BioBlock =
      type === 'button'
        ? {
            id: uid('btn'),
            type: 'button',
            label: 'Novo botão',
            action: 'link',
            phone: '',
            message: '',
            url: '',
            image_url: '',
          }
        : type === 'logo_card'
          ? {
              id: uid('card'),
              type: 'logo_card',
              title: 'TÍTULO',
              title_accent: 'DESTAQUE',
              image_url: '',
            }
          : {
              id: uid('img'),
              type: 'image',
              label: 'Nova imagem',
              image_url: '',
            };
    setContent((c) => ({ ...c, blocks: [...(c.blocks || []), base] }));
  };

  const applyTemplate = (key: string) => {
    setTemplateKey(key);
    const next = defaults[key];
    if (next) setContent(JSON.parse(JSON.stringify(next)));
  };

  const pickFile = (key: string) => fileRefs.current[key]?.click();

  const onFile = async (key: string, file?: File | null, apply?: (url: string) => void) => {
    if (!file) return;
    setLocalError('');
    setUploading(key);
    try {
      const url = await uploadImage(file);
      apply?.(url);
    } catch (err: any) {
      setLocalError(err?.response?.data?.error || err.message || 'Falha no upload');
    } finally {
      setUploading(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    await onSave({
      name,
      slug: slugify(slug || name),
      domain_id: domainId === 'system' ? null : Number(domainId),
      template_key: templateKey,
      content,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <form onSubmit={submit} className="max-w-[1500px] mx-auto px-4 py-6 lg:px-8">
        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div>
            <button type="button" onClick={onBack} className="flex items-center gap-2 text-white/70 hover:text-white mb-3">
              <FaArrowLeft /> Voltar
            </button>
            <h1 className="text-3xl font-black">{title}</h1>
            {subtitle ? <p className="text-white/60 mt-1">{subtitle}</p> : null}
            {(publicUrl || previewUrl) ? (
              <p className="text-emerald-300 text-sm mt-2 font-mono break-all">{publicUrl || previewUrl}</p>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={!!saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black disabled:opacity-50"
          >
            <FaSave /> {saving ? 'Salvando...' : 'Salvar página'}
          </button>
        </div>

        {(error || localError) ? (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-200">
            {error || localError}
          </div>
        ) : null}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-8 items-start">
          {/* FORM */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
              <h2 className="text-xl font-black">Link e domínio</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Nome interno</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slug) setSlug(slugify(e.target.value));
                    }}
                    placeholder="Ex.: Thiago Oliveira"
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Caminho do link (slug)</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3 font-mono"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="thiago-oliveira"
                    required
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-sm text-white/70 font-bold">Domínio</span>
                <select
                  className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                  value={domainId}
                  onChange={(e) => setDomainId(e.target.value)}
                >
                  {domains.map((d) => (
                    <option key={String(d.id)} value={String(d.id)}>{d.label || d.host}</option>
                  ))}
                </select>
              </label>
            </section>

            {templates.length > 0 ? (
              <section className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
                <h2 className="text-xl font-black">Modelo</h2>
                <div className="grid md:grid-cols-2 gap-3">
                  {templates.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => applyTemplate(t.key)}
                      className={`text-left rounded-xl border-2 p-4 transition ${
                        templateKey === t.key
                          ? 'border-emerald-400 bg-emerald-500/10'
                          : 'border-white/10 bg-slate-950/40 hover:border-white/30'
                      }`}
                    >
                      <div className="font-black">{t.label}</div>
                      <div className="text-sm text-white/60 mt-1">{t.description}</div>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
              <h2 className="text-xl font-black">Perfil</h2>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-white/10 border-2 border-emerald-400/50">
                  {content.profile_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={content.profile_photo} alt="" className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div>
                  <input
                    ref={(el) => { fileRefs.current.profile = el; }}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onFile('profile', e.target.files?.[0], (url) => patchContent({ profile_photo: url }))}
                  />
                  <button type="button" onClick={() => pickFile('profile')} className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 font-bold">
                    {uploading === 'profile' ? 'Enviando...' : 'Enviar foto de perfil'}
                  </button>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Nome exibido</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                    value={content.display_name || ''}
                    onChange={(e) => patchContent({ display_name: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Cargo / título</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                    value={content.title || ''}
                    onChange={(e) => patchContent({ title: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Facebook</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                    value={content.facebook_url || ''}
                    onChange={(e) => patchContent({ facebook_url: e.target.value })}
                    placeholder="https://facebook.com/..."
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Instagram</span>
                  <input
                    className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                    value={content.instagram_url || ''}
                    onChange={(e) => patchContent({ instagram_url: e.target.value })}
                    placeholder="https://instagram.com/..."
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Cor de fundo</span>
                  <input
                    type="color"
                    className="mt-1 w-full h-12 rounded-xl bg-slate-950/60 border border-white/15 px-2"
                    value={content.background_color || '#0b1b3a'}
                    onChange={(e) => patchContent({ background_color: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-white/70 font-bold">Cor dos botões</span>
                  <input
                    type="color"
                    className="mt-1 w-full h-12 rounded-xl bg-slate-950/60 border border-white/15 px-2"
                    value={content.button_color || '#14532d'}
                    onChange={(e) => patchContent({ button_color: e.target.value })}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-xl font-black">Cards e botões</h2>
                <div className="flex gap-2 flex-wrap">
                  <button type="button" onClick={() => addBlock('button')} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 font-bold text-sm">
                    <FaPlus /> Botão
                  </button>
                  <button type="button" onClick={() => addBlock('logo_card')} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 font-bold text-sm">
                    <FaPlus /> Card logos
                  </button>
                  <button type="button" onClick={() => addBlock('image')} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-500/20 border border-violet-400/40 font-bold text-sm">
                    <FaPlus /> Imagem
                  </button>
                </div>
              </div>

              {(content.blocks || []).map((block, idx) => (
                <div key={block.id} className="rounded-xl border border-white/10 bg-slate-950/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-white/70 font-bold">
                      <FaGripVertical /> #{idx + 1}{' '}
                      {block.type === 'button' ? 'Botão' : block.type === 'logo_card' ? 'Card logos' : 'Imagem'}
                    </div>
                    <button type="button" onClick={() => removeBlock(block.id)} className="text-red-300 hover:text-red-200">
                      <FaTrash />
                    </button>
                  </div>

                  {block.type === 'button' ? (
                    <>
                      <label className="block">
                        <span className="text-sm text-white/70 font-bold">Texto do botão</span>
                        <input
                          className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                          value={block.label || ''}
                          onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                        />
                      </label>
                      <label className="block">
                        <span className="text-sm text-white/70 font-bold">Ação</span>
                        <select
                          className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                          value={block.action === 'url' ? 'file' : (block.action || 'link')}
                          onChange={(e) => updateBlock(block.id, { action: e.target.value as BioBlock['action'], url: '' })}
                        >
                          <option value="whatsapp">Abrir WhatsApp (mensagem pronta)</option>
                          <option value="link">Abrir link (Google Maps, site, Meu Negócio…)</option>
                          <option value="file">Abrir arquivo (upload do computador)</option>
                          <option value="image">Mostrar imagem (ex.: CNPJ / certificação)</option>
                        </select>
                      </label>
                      {block.action === 'whatsapp' ? (
                        <div className="grid md:grid-cols-2 gap-3">
                          <label className="block">
                            <span className="text-sm text-white/70 font-bold flex items-center gap-2"><FaWhatsapp /> Número WhatsApp</span>
                            <input
                              className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                              value={block.phone || ''}
                              onChange={(e) => updateBlock(block.id, { phone: e.target.value })}
                              placeholder="5562..."
                            />
                          </label>
                          <label className="block md:col-span-2">
                            <span className="text-sm text-white/70 font-bold">Mensagem pronta ao clicar</span>
                            <textarea
                              className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3 min-h-[90px]"
                              value={block.message || ''}
                              onChange={(e) => updateBlock(block.id, { message: e.target.value })}
                            />
                          </label>
                        </div>
                      ) : null}
                      {block.action === 'link' ? (
                        <label className="block">
                          <span className="text-sm text-white/70 font-bold flex items-center gap-2"><FaLink /> Link (Google Maps, site, etc.)</span>
                          <input
                            className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                            value={block.url || ''}
                            onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                            placeholder="https://maps.google.com/... ou https://g.page/..."
                          />
                          <p className="mt-2 text-xs text-white/50">Cole aqui o link do Google Maps / Meu Negócio / site.</p>
                        </label>
                      ) : null}
                      {block.action === 'file' || block.action === 'url' ? (
                        <div>
                          <input
                            ref={(el) => { fileRefs.current[`blk_file_${block.id}`] = el; }}
                            type="file"
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                            className="hidden"
                            onChange={(e) => onFile(`blk_file_${block.id}`, e.target.files?.[0], (url) => updateBlock(block.id, { url, image_url: '', action: 'file' }))}
                          />
                          <button
                            type="button"
                            onClick={() => pickFile(`blk_file_${block.id}`)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 font-bold"
                          >
                            <FaLink /> {uploading === `blk_file_${block.id}` ? 'Enviando...' : (block.url ? 'Trocar arquivo' : 'Enviar arquivo do computador')}
                          </button>
                          {block.url ? (
                            <div className="mt-3 text-sm text-emerald-300 break-all">
                              Arquivo pronto: {block.url.split('/').pop()}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-white/50">Selecione o arquivo no seu computador (imagem, PDF, documento…).</p>
                          )}
                        </div>
                      ) : null}
                      {block.action === 'image' ? (
                        <div>
                          <input
                            ref={(el) => { fileRefs.current[`blk_${block.id}`] = el; }}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => onFile(`blk_${block.id}`, e.target.files?.[0], (url) => updateBlock(block.id, { image_url: url }))}
                          />
                          <button type="button" onClick={() => pickFile(`blk_${block.id}`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 font-bold">
                            <FaImage /> {uploading === `blk_${block.id}` ? 'Enviando...' : (block.image_url ? 'Trocar imagem' : 'Enviar imagem do computador')}
                          </button>
                          {block.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={block.image_url} alt="" className="mt-3 max-h-40 rounded-lg object-contain" />
                          ) : null}
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  {block.type === 'logo_card' ? (
                    <>
                      <div className="grid md:grid-cols-2 gap-3">
                        <label className="block">
                          <span className="text-sm text-white/70 font-bold">Título</span>
                          <input
                            className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                            value={block.title || ''}
                            onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                          />
                        </label>
                        <label className="block">
                          <span className="text-sm text-white/70 font-bold">Destaque</span>
                          <input
                            className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                            value={block.title_accent || ''}
                            onChange={(e) => updateBlock(block.id, { title_accent: e.target.value })}
                          />
                        </label>
                      </div>
                      <input
                        ref={(el) => { fileRefs.current[`blk_${block.id}`] = el; }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => onFile(`blk_${block.id}`, e.target.files?.[0], (url) => updateBlock(block.id, { image_url: url }))}
                      />
                      <button type="button" onClick={() => pickFile(`blk_${block.id}`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 font-bold">
                        <FaImage /> {uploading === `blk_${block.id}` ? 'Enviando...' : 'Enviar imagem dos logos do computador'}
                      </button>
                      {block.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={block.image_url} alt="" className="mt-3 max-h-40 rounded-lg object-contain" />
                      ) : null}
                    </>
                  ) : null}

                  {block.type === 'image' ? (
                    <>
                      <label className="block">
                        <span className="text-sm text-white/70 font-bold">Rótulo</span>
                        <input
                          className="mt-1 w-full rounded-xl bg-slate-950/60 border border-white/15 px-4 py-3"
                          value={block.label || ''}
                          onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                        />
                      </label>
                      <input
                        ref={(el) => { fileRefs.current[`blk_${block.id}`] = el; }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => onFile(`blk_${block.id}`, e.target.files?.[0], (url) => updateBlock(block.id, { image_url: url }))}
                      />
                      <button type="button" onClick={() => pickFile(`blk_${block.id}`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 font-bold">
                        <FaImage /> {uploading === `blk_${block.id}` ? 'Enviando...' : 'Enviar imagem do computador'}
                      </button>
                      {block.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={block.image_url} alt="" className="mt-3 max-h-40 rounded-lg object-contain" />
                      ) : null}
                    </>
                  ) : null}
                </div>
              ))}
            </section>
          </div>

          {/* PREVIEW STICKY */}
          <aside className="xl:sticky xl:top-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 mb-3">
              <div className="font-black text-lg">Prévia ao vivo</div>
              <div className="text-sm text-white/60">Atualiza conforme você edita. Fica fixa do lado.</div>
            </div>
            <BioPagePreview content={content} />
          </aside>
        </div>
      </form>
    </div>
  );
}
