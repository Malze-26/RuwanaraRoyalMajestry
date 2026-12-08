import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PublicHeader from '../public/PublicHeader';
import PublicFooter from '../public/PublicFooter';
import useFetch from '../../hooks/useFetch';
import { getHotelInfo, getSocialLinks } from '../../api/publicApi';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const { data: hotelInfo } = useFetch(getHotelInfo, []);
  const { data: socialLinks } = useFetch(getSocialLinks, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-hotel-ivory text-hotel-charcoal">
      <PublicHeader hotelInfo={hotelInfo} />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter hotelInfo={hotelInfo} socialLinks={socialLinks || []} />
    </div>
  );
}
