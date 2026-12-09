import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Phone, Mail } from 'lucide-react';
import { Image } from '@/components/ui/image';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import useActiveModules from '@/hooks/useActiveModules';
import { DEFAULT_FOOTER_LINKS, parseFooterLinks, getValidNamaDesa, getLogoUrl } from '@/lib/websiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';

// Module to route mapping for public pages (footer links)
const FOOTER_MODULE_ROUTES = {
  '/': 'dashboard',
  '/profil-desa': 'profil',
  '/perangkat-desa': 'perangkat',
  '/berita': 'berita',
  '/rencana-pembangunan': 'pembangunan',
  '/transparansi-apbdes': 'apbdes',
  '/layanan-surat': 'surat',
  '/marketplace-umkm': 'umkm',
  '/aspirasi': 'aspirasi',
  '/pengumuman': 'pengumuman',
  '/kontak-darurat': 'kontak_darurat',
  '/realisasi-pembangunan': 'realisasi',
};

export default function PublicFooter() {
  const { settings } = useWebsiteSettings();
  const { isModuleActive, loading: modulesLoading } = useActiveModules();
  const savedLinks = parseFooterLinks(settings.footer_links);
  const links = savedLinks.length > 0 ? savedLinks : DEFAULT_FOOTER_LINKS;
  const narasi = settings.footer_narasi || '';
  const term = getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa);
  const brandFooter = term.isKelurahan ? 'KELOLA KELURAHAN' : 'KELOLA DESA';
  const copyright =
    settings.footer_copyright ||
    `© ${new Date().getFullYear()} ${brandFooter} - ${term.instansi.toUpperCase()} ${getValidNamaDesa(settings).toUpperCase()}.`;

  // Filter links by active modules
  const filteredLinks = useMemo(() => {
    if (modulesLoading) return [];
    return links.filter((link) => {
      // External links always shown
      if (/^https?:\/\//i.test(link.url)) return true;
      // Home always shown
      if (link.url === '/') return true;
      // Check if module is active
      const moduleKey = FOOTER_MODULE_ROUTES[link.url];
      if (moduleKey && !isModuleActive(moduleKey)) {
        return false;
      }
      return true;
    });
  }, [links, isModuleActive, modulesLoading]);

  return (
    <footer className="bg-primary text-primary-foreground mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center overflow-hidden">
                {getLogoUrl(settings) ? (
                  <Image src={getLogoUrl(settings)} alt="Logo Desa" className="w-full h-full" fittingType="fit" />
                ) : (
                  <Building2 className="w-5 h-5 text-primary" />
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-lg">{getValidNamaDesa(settings)}</h3>
                <p className="text-xs text-primary-foreground/60">{term.instansi} {getValidNamaDesa(settings)}</p>
              </div>
            </div>
            <p className="text-sm text-primary-foreground/70 leading-relaxed text-justify">{narasi}</p>
          </div>

          <div>
            <h4 className="font-bold text-sm mb-4 uppercase tracking-wider text-primary-foreground/90">Tautan Cepat</h4>
            {modulesLoading ? (
              <div className="flex items-center gap-2 text-sm text-primary-foreground/70">
                <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                <span>Memuat tautan...</span>
              </div>
            ) : (
              <ul className="space-y-2 text-sm">
                {filteredLinks.map((link, index) => (
                  <li key={`${link.url}-${index}`}>
                    {/^https?:\/\//i.test(link.url) ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-foreground/70 hover:text-accent transition-colors"
                      >
                        {link.label || link.url}
                      </a>
                    ) : (
                      <Link to={link.url || '/'} className="text-primary-foreground/70 hover:text-accent transition-colors">
                        {link.label || link.url}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="font-bold text-sm mb-4 uppercase tracking-wider text-primary-foreground/90">Kontak</h4>
            <ul className="space-y-3 text-sm text-primary-foreground/70">
              {settings.footer_alamat && (
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5 text-accent" />
                  <span className="whitespace-pre-line">{settings.footer_alamat}</span>
                </li>
              )}
              {settings.footer_telepon && (
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4 flex-shrink-0 text-accent" />
                  <span>{settings.footer_telepon}</span>
                </li>
              )}
              {settings.footer_email && (
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 flex-shrink-0 text-accent" />
                  <span>{settings.footer_email}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-6 text-center text-xs text-primary-foreground/50">
          {settings.footer_copyright_url ? (
            <a
              href={settings.footer_copyright_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 underline decoration-sky-400/70 underline-offset-4 transition-colors"
            >
              {copyright}
            </a>
          ) : (
            <p>{copyright}</p>
          )}
        </div>
      </div>
    </footer>
  );
}