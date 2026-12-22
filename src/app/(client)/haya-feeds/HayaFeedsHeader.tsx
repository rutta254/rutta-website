import SiteHeader from '@/components/SiteHeader';

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#what-we-do', label: 'What we do' },
  { href: '#production', label: 'Production' },
  { href: '#sdg', label: 'SDGs' },
  { href: '#invest', label: 'Invest' },
];

export default function HayaFeedsHeader() {
  return (
    <SiteHeader
      initials="HF"
      nameFirst="Haya"
      nameSecond="Feeds"
      accent="emerald"
      nav={NAV}
      cta={{ href: '#feeds', label: 'Shop feeds' }}
    />
  );
}