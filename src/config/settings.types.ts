export type UiLanguage = "en" | "ja";

export interface UiSettings {
  language: UiLanguage;
}

export type HeaderMenuItem = "about" | "rss" | "search" | "theme";

export type ThemeMode = "system" | "light" | "dark";

export interface SiteSettings {
  name: string;
  description: string;
  url: string;
  favicon: string;
  lang: string;
  locale: string;
  titleSeparator: string;
  rssEnabled: boolean;
  rssLimit: number;
}

export interface AboutSectionSettings {
  enabled: boolean;
  title: string;
  description: string;
}

export interface AboutProfileSettings {
  enabled: boolean;
  title: string;
  name: string;
  role: string;
  image: string;
  imageAlt: string;
  description: string;
}

export interface AboutEquipmentSettings {
  enabled: boolean;
  title: string;
  cameras: string[];
  lenses: string[];
}

export interface AboutSettings {
  enabled: boolean;
  menuLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  site: AboutSectionSettings;
  profile: AboutProfileSettings;
  equipment: AboutEquipmentSettings;
}

export interface HomeSettings {
  heading: {
    showEyebrow: boolean;
    showTitle: boolean;
    showDescription: boolean;
  };
}

export interface HeaderSettings {
  menu: HeaderMenuItem[];
  icons: {
    about: string;
    rss: string;
    search: string;
    themeLight: string;
    themeDark: string;
  };
}

export interface GallerySettings {
  rowHeight: number;
  gap: number;
  eagerCount: number;
  loadBatchSize: number;
  thumbnailMaxWidth: number;
  lightboxMaxWidth: number;
  thumbnailQuality: number;
  lightboxQuality: number;
  deleteMissingMetadata: boolean;
  lightboxCaption: {
    showAlt: boolean;
    showTitle: boolean;
    showDescription: boolean;
    showTags: boolean;
    showExif: boolean;
    showExifDate: boolean;
    dateTimeFormat: string;
    showExifCamera: boolean;
    showExifLens: boolean;
    showExifAperture: boolean;
    showExifShutterSpeed: boolean;
    showExifIso: boolean;
  };
}

export interface SecuritySettings {
  preventImageDownload: boolean;
}

export interface RobotsSettings {
  allowAll: boolean;
  includeSitemap: boolean;
  customRules: string[];
}

export interface ThemeSettings {
  default: ThemeMode;
}

export interface Settings {
  site: SiteSettings;
  ui: UiSettings;
  about: AboutSettings;
  home: HomeSettings;
  header: HeaderSettings;
  gallery: GallerySettings;
  security: SecuritySettings;
  robots: RobotsSettings;
  theme: ThemeSettings;
}
