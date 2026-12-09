const { query } = require('../database/connection');

let ensured = false;
let ensuring = null;

async function ensureBioPageTables() {
  if (ensured) return;
  if (ensuring) return ensuring;

  ensuring = (async () => {
    // domain_id aponta para wa_link_domains quando a tabela existir (sem FK rígida)
    await query(`
      CREATE TABLE IF NOT EXISTS bio_pages (
        id SERIAL PRIMARY KEY,
        tenant_id INTEGER NOT NULL,
        domain_id INTEGER,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(80) NOT NULL,
        template_key VARCHAR(40) NOT NULL DEFAULT 'nettcred',
        content JSONB NOT NULL DEFAULT '{}'::jsonb,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_by INTEGER,
        created_by_name VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await query(`
      CREATE UNIQUE INDEX IF NOT EXISTS bio_pages_tenant_domain_slug_uidx
      ON bio_pages (tenant_id, COALESCE(domain_id, 0), LOWER(slug))
    `);

    await query(`CREATE INDEX IF NOT EXISTS bio_pages_tenant_idx ON bio_pages (tenant_id)`);
    await query(`CREATE INDEX IF NOT EXISTS bio_pages_slug_idx ON bio_pages (LOWER(slug))`);

    await query(`
      CREATE TABLE IF NOT EXISTS bio_page_clicks (
        id BIGSERIAL PRIMARY KEY,
        tenant_id INTEGER NOT NULL,
        page_id INTEGER NOT NULL REFERENCES bio_pages(id) ON DELETE CASCADE,
        block_id VARCHAR(80),
        block_label VARCHAR(255),
        action_type VARCHAR(40),
        target TEXT,
        ip VARCHAR(80),
        user_agent TEXT,
        referer TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await query(`CREATE INDEX IF NOT EXISTS bio_page_clicks_page_idx ON bio_page_clicks (page_id)`);
    await query(`CREATE INDEX IF NOT EXISTS bio_page_clicks_tenant_idx ON bio_page_clicks (tenant_id)`);
    await query(`CREATE INDEX IF NOT EXISTS bio_page_clicks_created_idx ON bio_page_clicks (created_at DESC)`);

    ensured = true;
  })();

  try {
    await ensuring;
  } finally {
    ensuring = null;
  }
}

module.exports = { ensureBioPageTables };
