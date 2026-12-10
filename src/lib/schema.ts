import { siteConfig } from "../../site.config";
import { getCompany, type Locale } from "../i18n/ui";

const siteUrl = siteConfig.siteUrl ?? "https://www.szgsin.com/";
const absoluteUrl = (path: string) => new URL(path, siteUrl).toString();
const organizationId = absoluteUrl("/#organization");
const websiteId = absoluteUrl("/#website");

export const organizationSchema = (lang: Locale = "en") => {
  const company = getCompany(lang);
  const isEnglish = lang === "en";
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId,
    name: company.legalName,
    legalName: company.legalName,
    alternateName: [
      company.brandName,
      isEnglish ? "深圳金鑫绿建股份有限公司" : company.legalName,
    ],
    slogan: company.slogan,
    description:
      "Shenzhen GSIN Green Building Co., Ltd. (GSIN Steel Structure), founded 1998, is a steel structure contractor providing design, fabrication and installation of super high-rise, long-span and prefabricated steel buildings in Shenzhen, China.",
    url: absoluteUrl("/"),
    logo: absoluteUrl(company.logo),
    foundingDate: "1998",
    telephone: company.phone,
    email: company.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: isEnglish
        ? "No. 9 Xinfeng 2nd Road, Nianfeng Community, Pingdi Street, Longgang District"
        : "广东省深圳市龙岗区坪地街道年丰社区新丰二路9号",
      addressLocality: isEnglish ? "Shenzhen" : "深圳市",
      addressRegion: isEnglish ? "Guangdong" : "广东省",
      postalCode: company.postcode,
      addressCountry: "CN",
    },
  };
};

export const websiteSchema = () => ({
  "@type": "WebSite",
  "@id": websiteId,
  url: absoluteUrl("/"),
  name: "GSIN Steel Structure",
  publisher: { "@id": organizationId },
});

export const entityIds = { organizationId, websiteId };
