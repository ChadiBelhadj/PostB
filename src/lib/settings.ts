import "server-only";
import { cache } from "react";
import { db } from "./db";

export const DEFAULT_SETTINGS = {
  siteName: "Jpense",
  tagline: "Ton orientation après le bac, au même endroit.",
  bannerEnabled: "false",
  bannerText: "",
  bannerLink: "",
  contactEmail: "",
  whatsappUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  telegramUrl: "",
};

export type SiteSettings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof SiteSettings;

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await db.setting.findMany();
  const settings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key in settings) settings[row.key as SettingKey] = row.value;
  }
  return settings;
});
