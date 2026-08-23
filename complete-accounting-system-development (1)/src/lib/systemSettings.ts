import "server-only";

import { pool } from "@/db";

let settingsReadyPromise: Promise<void> | null = null;

/**
 * Non-destructive bootstrap for the settings table.
 * Handles older Neon/Vercel databases that predate app_name/app_tagline.
 */
export async function ensureSystemSettingsReady() {
  if (settingsReadyPromise) return settingsReadyPromise;

  settingsReadyPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        company_name varchar(255) DEFAULT 'شركة النماء للتجارة والخدمات',
        company_address text DEFAULT 'القاهرة - جمهورية مصر العربية',
        company_phone varchar(50) DEFAULT '01000000000',
        company_email varchar(100) DEFAULT 'info@alnamaa.com',
        tax_number varchar(100) DEFAULT '123-456-789',
        commercial_register varchar(100) DEFAULT '987654',
        currency_symbol varchar(20) DEFAULT 'ج.م',
        app_name varchar(150) DEFAULT 'المُحاسِب الذكي',
        app_tagline varchar(200) DEFAULT 'البرنامج المالي المتكامل',
        default_vat_rate numeric(5,2) DEFAULT 14.00,
        default_daily_hours numeric(5,2) DEFAULT 9.00,
        default_work_days_per_month integer DEFAULT 30,
        default_overtime_multiplier numeric(5,2) DEFAULT 1.50,
        updated_at timestamp DEFAULT now()
      )
    `);

    // Safe upgrade for older settings tables.
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS company_name varchar(255) DEFAULT 'شركة النماء للتجارة والخدمات'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS company_address text DEFAULT 'القاهرة - جمهورية مصر العربية'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS company_phone varchar(50) DEFAULT '01000000000'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS company_email varchar(100) DEFAULT 'info@alnamaa.com'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS tax_number varchar(100) DEFAULT '123-456-789'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS commercial_register varchar(100) DEFAULT '987654'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS currency_symbol varchar(20) DEFAULT 'ج.م'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS app_name varchar(150) DEFAULT 'المُحاسِب الذكي'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS app_tagline varchar(200) DEFAULT 'البرنامج المالي المتكامل'`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS default_vat_rate numeric(5,2) DEFAULT 14.00`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS default_daily_hours numeric(5,2) DEFAULT 9.00`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS default_work_days_per_month integer DEFAULT 30`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS default_overtime_multiplier numeric(5,2) DEFAULT 1.50`);
    await pool.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS updated_at timestamp DEFAULT now()`);

    // Guarantee one settings row for a brand-new cloud database.
    await pool.query(`
      INSERT INTO settings (company_name, app_name, app_tagline)
      SELECT 'شركة النماء للتجارة والخدمات', 'المُحاسِب الذكي', 'البرنامج المالي المتكامل'
      WHERE NOT EXISTS (SELECT 1 FROM settings)
    `);

    // Old seed versions could create duplicate settings rows. Keep only the
    // newest row so a refresh can never restore an older program name.
    await pool.query(`
      DELETE FROM settings
      WHERE id <> (
        SELECT id
        FROM settings
        ORDER BY updated_at DESC NULLS LAST, id DESC
        LIMIT 1
      )
    `);
  })().catch((error) => {
    settingsReadyPromise = null;
    throw error;
  });

  return settingsReadyPromise;
}
