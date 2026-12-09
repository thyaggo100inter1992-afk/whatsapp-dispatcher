const { query } = require('../database/connection');
const { ensureBioPageTables } = require('../helpers/bio-page-schema');

const RESERVED_SLUGS = new Set([
  'w', 'l', 'api', 'admin', 'login', 'gestao', 'p', 'paginas-equipe', 'bio', 'bio-pages',
  'public', 'auth', 'index', 'home', 'favicon', '_next', 'static', 'media',
]);

function systemHost() {
  const raw = process.env.FRONTEND_URL || 'https://sistemasnettsistemas.com.br';
  return String(raw).replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim() || 'sistemasnettsistemas.com.br';
}

function isSystemDomain(host) {
  if (!host) return true;
  return String(host).toLowerCase() === systemHost().toLowerCase();
}

function normalizeSlug(value) {
  const normalized = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (!normalized) return '';
  if (RESERVED_SLUGS.has(normalized)) {
    throw new Error(`O nome do link "${normalized}" é reservado. Escolha outro.`);
  }
  return normalized;
}

function newId(prefix = 'b') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultNettcredContent() {
  return {
    profile_photo: '',
    display_name: 'NOME DO FUNCIONÁRIO',
    title: 'CORRESPONDENTE BANCARIO',
    facebook_url: '',
    instagram_url: '',
    background_color: '#0b1b3a',
    button_color: '#14532d',
    blocks: [
      {
        id: newId('btn'),
        type: 'button',
        label: 'Whatsapp da Empresa',
        action: 'whatsapp',
        phone: '',
        message: 'Olá! Vim pelo link e gostaria de mais informações.',
        url: '',
        image_url: '',
      },
      {
        id: newId('btn'),
        type: 'button',
        label: 'Certificações',
        action: 'image',
        phone: '',
        message: '',
        url: '',
        image_url: '',
      },
      {
        id: newId('btn'),
        type: 'button',
        label: 'CNPJ da Empresa',
        action: 'image',
        phone: '',
        message: '',
        url: '',
        image_url: '',
      },
      {
        id: newId('btn'),
        type: 'button',
        label: 'Visite nosso Site',
        action: 'link',
        phone: '',
        message: '',
        url: '',
        image_url: '',
      },
      {
        id: newId('btn'),
        type: 'button',
        label: 'Google Meus Negocios',
        action: 'link',
        phone: '',
        message: '',
        url: '',
        image_url: '',
      },
      {
        id: newId('card'),
        type: 'logo_card',
        title: 'BANCOS QUE',
        title_accent: 'TRABALHAMOS',
        image_url: '',
      },
      {
        id: newId('img'),
        type: 'image',
        label: 'Logo rodapé',
        image_url: '',
      },
    ],
  };
}

function blankContent() {
  return {
    profile_photo: '',
    display_name: '',
    title: '',
    facebook_url: '',
    instagram_url: '',
    background_color: '#0b1b3a',
    button_color: '#14532d',
    blocks: [],
  };
}

function sanitizeContent(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const blocks = Array.isArray(src.blocks) ? src.blocks : [];
  return {
    profile_photo: String(src.profile_photo || ''),
    display_name: String(src.display_name || '').slice(0, 120),
    title: String(src.title || '').slice(0, 120),
    facebook_url: String(src.facebook_url || '').slice(0, 500),
    instagram_url: String(src.instagram_url || '').slice(0, 500),
    background_color: String(src.background_color || '#0b1b3a').slice(0, 30),
    button_color: String(src.button_color || '#14532d').slice(0, 30),
    blocks: blocks.map((b) => ({
      id: String(b.id || newId('blk')).slice(0, 80),
      type: ['button', 'image', 'logo_card'].includes(b.type) ? b.type : 'button',
      label: String(b.label || '').slice(0, 120),
      action: ['whatsapp', 'link', 'file', 'url', 'image'].includes(b.action)
        ? (b.action === 'url' ? 'file' : b.action)
        : 'link',
      phone: String(b.phone || '').replace(/\D/g, '').slice(0, 20),
      message: String(b.message || '').slice(0, 1000),
      url: String(b.url || '').slice(0, 1000),
      image_url: String(b.image_url || '').slice(0, 1000),
      title: String(b.title || '').slice(0, 120),
      title_accent: String(b.title_accent || '').slice(0, 120),
    })),
  };
}

function publicUrlFor(page) {
  const host = page.domain_host || systemHost();
  const h = String(host).replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return `https://${h}/p/${encodeURIComponent(page.slug)}`;
}

async function listAuthorizedDomains(tenantId) {
  try {
    const result = await query(
      `SELECT d.id, d.host, d.dns_status, d.ssl_status, d.is_active, d.visibility
       FROM wa_link_domains d
       WHERE d.is_active = true
         AND (
           d.visibility = 'all'
           OR EXISTS (
             SELECT 1 FROM wa_link_domain_tenants x
             WHERE x.domain_id = d.id AND x.tenant_id = $1
           )
         )
       ORDER BY d.host ASC`,
      [tenantId]
    );
    return result.rows;
  } catch (error) {
    console.warn('⚠️ Domínios wa_link indisponíveis:', error.message);
    return [];
  }
}

async function domainAllowedForTenant(domainId, tenantId) {
  if (!domainId) return true;
  const result = await query(
    `SELECT id FROM wa_link_domains d
     WHERE d.id = $1 AND d.is_active = true
       AND (
         d.visibility = 'all'
         OR EXISTS (
           SELECT 1 FROM wa_link_domain_tenants x
           WHERE x.domain_id = d.id AND x.tenant_id = $2
         )
       )`,
    [domainId, tenantId]
  );
  return result.rows.length > 0;
}

async function assertSlugFree(tenantId, domainId, slug, ignoreId) {
  const result = await query(
    `SELECT id FROM bio_pages
     WHERE tenant_id = $1
       AND COALESCE(domain_id, 0) = COALESCE($2, 0)
       AND LOWER(slug) = LOWER($3)
       AND ($4::int IS NULL OR id <> $4)`,
    [tenantId, domainId || null, slug, ignoreId || null]
  );
  if (result.rows.length) {
    throw new Error('Já existe uma página com esse caminho neste domínio.');
  }
}

async function getMeta(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const domains = await listAuthorizedDomains(tenantId);
    const sys = systemHost();
    const selector = [
      {
        id: 'system',
        host: sys,
        label: `${sys} (sistema)`,
        is_system: true,
        dns_status: 'ok',
        ssl_status: 'ok',
        is_active: true,
      },
      ...domains.map((d) => ({
        id: d.id,
        host: d.host,
        label: d.host,
        is_system: false,
        dns_status: d.dns_status,
        ssl_status: d.ssl_status,
        is_active: d.is_active,
      })),
    ];

    res.json({
      success: true,
      data: {
        selector,
        templates: [
          { key: 'nettcred', label: 'Modelo NettCred (pronto)', description: 'Igual ao cartão com WhatsApp, CNPJ, bancos e logo' },
          { key: 'blank', label: 'Modelo em branco', description: 'Comece do zero e adicione os cards' },
        ],
        defaults: {
          nettcred: defaultNettcredContent(),
          blank: blankContent(),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function listPages(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const result = await query(
      `SELECT p.*, d.host AS domain_host,
              (SELECT COUNT(*)::int FROM bio_page_clicks c WHERE c.page_id = p.id) AS clicks_count
       FROM bio_pages p
       LEFT JOIN wa_link_domains d ON d.id = p.domain_id
       WHERE p.tenant_id = $1
       ORDER BY p.updated_at DESC`,
      [tenantId]
    );

    const rows = result.rows.map((row) => ({
      ...row,
      public_url: publicUrlFor(row),
      domain_label: row.domain_host || `${systemHost()} (sistema)`,
    }));

    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getPage(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const result = await query(
      `SELECT p.*, d.host AS domain_host,
              (SELECT COUNT(*)::int FROM bio_page_clicks c WHERE c.page_id = p.id) AS clicks_count
       FROM bio_pages p
       LEFT JOIN wa_link_domains d ON d.id = p.domain_id
       WHERE p.id = $1 AND p.tenant_id = $2`,
      [req.params.id, tenantId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }
    const row = result.rows[0];
    res.json({
      success: true,
      data: {
        ...row,
        public_url: publicUrlFor(row),
        domain_label: row.domain_host || `${systemHost()} (sistema)`,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function createPage(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const { name, slug, domain_id, template_key, content } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Informe o nome interno da página.' });
    }

    let cleanSlug;
    try {
      cleanSlug = normalizeSlug(slug || name);
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }
    if (!cleanSlug) {
      return res.status(400).json({ success: false, message: 'Informe o caminho do link (slug).' });
    }

    let domainId = domain_id && domain_id !== 'system' ? Number(domain_id) : null;
    if (domainId) {
      const ok = await domainAllowedForTenant(domainId, tenantId);
      if (!ok) return res.status(400).json({ success: false, message: 'Domínio inválido para este tenant.' });
    }

    await assertSlugFree(tenantId, domainId, cleanSlug);

    const template = String(template_key || 'nettcred');
    const base = template === 'blank' ? blankContent() : defaultNettcredContent();
    const finalContent = sanitizeContent(content && Object.keys(content).length ? content : base);

    const user = req.user || {};
    const result = await query(
      `INSERT INTO bio_pages
        (tenant_id, domain_id, name, slug, template_key, content, created_by, created_by_name)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)
       RETURNING *`,
      [
        tenantId,
        domainId,
        String(name).trim().slice(0, 255),
        cleanSlug,
        template === 'blank' ? 'blank' : 'nettcred',
        JSON.stringify(finalContent),
        user.id || null,
        user.nome || user.name || null,
      ]
    );

    const row = result.rows[0];
    if (domainId) {
      const d = await query(`SELECT host FROM wa_link_domains WHERE id = $1`, [domainId]);
      row.domain_host = d.rows[0]?.host;
    }

    res.status(201).json({
      success: true,
      data: { ...row, public_url: publicUrlFor(row) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function updatePage(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const found = await query(`SELECT * FROM bio_pages WHERE id = $1 AND tenant_id = $2`, [req.params.id, tenantId]);
    if (!found.rows.length) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }

    const current = found.rows[0];
    const body = req.body || {};

    let cleanSlug = current.slug;
    if (body.slug !== undefined) {
      try {
        cleanSlug = normalizeSlug(body.slug || current.name);
      } catch (e) {
        return res.status(400).json({ success: false, message: e.message });
      }
    }

    let domainId = current.domain_id;
    if (body.domain_id !== undefined) {
      domainId = body.domain_id && body.domain_id !== 'system' ? Number(body.domain_id) : null;
      if (domainId) {
        const ok = await domainAllowedForTenant(domainId, tenantId);
        if (!ok) return res.status(400).json({ success: false, message: 'Domínio inválido para este tenant.' });
      }
    }

    if (cleanSlug !== current.slug || domainId !== current.domain_id) {
      await assertSlugFree(tenantId, domainId, cleanSlug, current.id);
    }

    const content = body.content !== undefined ? sanitizeContent(body.content) : current.content;
    const name = body.name !== undefined ? String(body.name).trim().slice(0, 255) : current.name;
    const isActive = body.is_active !== undefined ? !!body.is_active : current.is_active;
    const templateKey = body.template_key !== undefined
      ? (body.template_key === 'blank' ? 'blank' : 'nettcred')
      : current.template_key;

    const result = await query(
      `UPDATE bio_pages
       SET name = $1,
           slug = $2,
           domain_id = $3,
           content = $4::jsonb,
           is_active = $5,
           template_key = $6,
           updated_at = NOW()
       WHERE id = $7 AND tenant_id = $8
       RETURNING *`,
      [name, cleanSlug, domainId, JSON.stringify(content), isActive, templateKey, current.id, tenantId]
    );

    const row = result.rows[0];
    if (row.domain_id) {
      const d = await query(`SELECT host FROM wa_link_domains WHERE id = $1`, [row.domain_id]);
      row.domain_host = d.rows[0]?.host;
    }

    res.json({ success: true, data: { ...row, public_url: publicUrlFor(row) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function removePage(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const result = await query(
      `DELETE FROM bio_pages WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, tenantId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }
    res.json({ success: true, message: 'Página excluída' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getStats(req, res) {
  try {
    await ensureBioPageTables();
    const tenantId = req.tenant?.id;
    if (!tenantId) return res.status(401).json({ success: false, message: 'Tenant não identificado' });

    const pageId = Number(req.params.id);
    const found = await query(`SELECT id FROM bio_pages WHERE id = $1 AND tenant_id = $2`, [pageId, tenantId]);
    if (!found.rows.length) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }

    const byBlock = await query(
      `SELECT COALESCE(block_label, block_id, '(sem rótulo)') AS label,
              COUNT(*)::int AS clicks
       FROM bio_page_clicks
       WHERE page_id = $1 AND tenant_id = $2
       GROUP BY 1
       ORDER BY clicks DESC`,
      [pageId, tenantId]
    );

    const recent = await query(
      `SELECT id, block_label, action_type, target, created_at, ip
       FROM bio_page_clicks
       WHERE page_id = $1 AND tenant_id = $2
       ORDER BY created_at DESC
       LIMIT 50`,
      [pageId, tenantId]
    );

    const total = await query(
      `SELECT COUNT(*)::int AS total FROM bio_page_clicks WHERE page_id = $1 AND tenant_id = $2`,
      [pageId, tenantId]
    );

    res.json({
      success: true,
      data: {
        total_clicks: total.rows[0]?.total || 0,
        by_block: byBlock.rows,
        recent: recent.rows,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

function requestHost(req) {
  const xf = req.headers['x-forwarded-host'] || req.headers.host || '';
  return String(xf).split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}

function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (xf) return String(xf).split(',')[0].trim();
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || null;
}

async function findPublicPage(req, slug) {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug) return null;

  const pageHost = String(
    req.query?.host ||
    req.headers['x-page-host'] ||
    req.headers['x-forwarded-host'] ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');

  const host = pageHost || requestHost(req);

  if (host && !isSystemDomain(host) && !/^api\./i.test(host)) {
    const byDomain = await query(
      `SELECT p.*, d.host AS domain_host
       FROM bio_pages p
       JOIN wa_link_domains d ON d.id = p.domain_id
       WHERE LOWER(d.host) = $1
         AND LOWER(p.slug) = $2
         AND p.is_active = true
       LIMIT 1`,
      [host, cleanSlug]
    );
    if (byDomain.rows[0]) return byDomain.rows[0];
  }

  const bySystem = await query(
    `SELECT p.*, d.host AS domain_host
     FROM bio_pages p
     LEFT JOIN wa_link_domains d ON d.id = p.domain_id
     WHERE p.domain_id IS NULL
       AND LOWER(p.slug) = $1
       AND p.is_active = true
     ORDER BY p.id DESC
     LIMIT 1`,
    [cleanSlug]
  );
  if (bySystem.rows[0]) return bySystem.rows[0];

  // Fallback: slug ativo (útil quando a API é chamada sem o host do domínio público)
  const bySlug = await query(
    `SELECT p.*, d.host AS domain_host
     FROM bio_pages p
     LEFT JOIN wa_link_domains d ON d.id = p.domain_id
     WHERE LOWER(p.slug) = $1
       AND p.is_active = true
     ORDER BY p.id DESC
     LIMIT 1`,
    [cleanSlug]
  );
  return bySlug.rows[0] || null;
}

async function getPublicPage(req, res) {
  try {
    await ensureBioPageTables();
    const page = await findPublicPage(req, req.params.slug);
    if (!page) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }
    res.json({
      success: true,
      data: {
        id: page.id,
        slug: page.slug,
        name: page.name,
        content: page.content,
        public_url: publicUrlFor(page),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

function buildWhatsAppUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

function absoluteMediaUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const base = String(process.env.PUBLIC_API_URL || process.env.BACKEND_URL || process.env.FRONTEND_URL || 'https://api.sistemasnettsistemas.com.br')
    .replace(/\/api\/?$/, '')
    .replace(/\/$/, '');
  return `${base}${value.startsWith('/') ? value : `/${value}`}`;
}

async function trackPublicClick(req, res) {
  try {
    await ensureBioPageTables();
    const page = await findPublicPage(req, req.params.slug);
    if (!page) {
      return res.status(404).json({ success: false, message: 'Página não encontrada' });
    }

    const { block_id, preview } = req.body || {};
    if (preview) {
      return res.json({ success: true, data: { tracked: false } });
    }

    const content = page.content || {};
    const blocks = Array.isArray(content.blocks) ? content.blocks : [];
    const block = blocks.find((b) => String(b.id) === String(block_id)) || null;

    let redirectUrl = null;
    let actionType = block?.type || 'unknown';
    let target = null;
    let imageUrl = null;

    if (block?.type === 'button') {
      if (block.action === 'whatsapp') {
        actionType = 'whatsapp';
        redirectUrl = buildWhatsAppUrl(block.phone, block.message);
        target = block.phone;
      } else if (block.action === 'link') {
        actionType = 'link';
        redirectUrl = String(block.url || '').trim() || null;
        target = block.url;
      } else if (block.action === 'file' || block.action === 'url') {
        actionType = 'file';
        redirectUrl = absoluteMediaUrl(block.url);
        target = block.url;
      } else if (block.action === 'image') {
        actionType = 'image';
        imageUrl = absoluteMediaUrl(block.image_url);
        target = block.image_url;
      }
    } else if (block?.type === 'image' || block?.type === 'logo_card') {
      actionType = block.type;
      imageUrl = absoluteMediaUrl(block.image_url);
      target = block.image_url;
    }

    await query(
      `INSERT INTO bio_page_clicks
        (tenant_id, page_id, block_id, block_label, action_type, target, ip, user_agent, referer)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        page.tenant_id,
        page.id,
        block?.id || null,
        block?.label || block?.title || null,
        actionType,
        target,
        clientIp(req),
        req.headers['user-agent'] || null,
        req.headers.referer || null,
      ]
    );

    res.json({
      success: true,
      data: {
        tracked: true,
        redirect_url: redirectUrl,
        image_url: imageUrl,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getMeta,
  listPages,
  getPage,
  createPage,
  updatePage,
  removePage,
  getStats,
  getPublicPage,
  trackPublicClick,
  defaultNettcredContent,
  blankContent,
};
