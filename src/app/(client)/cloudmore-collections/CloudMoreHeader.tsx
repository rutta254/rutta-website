import SiteHeader from '@/components/SiteHeader';

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#gallery', label: '9:16 Gallery' },
];

export default function CloudMoreHeader() {
  return (
    <SiteHeader
      initials="CM"
      nameFirst="Cloud"
      nameSecond="More"
      accent="violet"
      nav={NAV}
      cta={{ href: '#store', label: 'Store' }}
    />
  );
}