import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import SaasLandingPage from '@/pages/SaasLandingPage';
import GovLandingPage from '@/pages/GovLandingPage';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '@/lib/saasCmsConfig';

export default function LandingRootRouter() {
  const location = useLocation();
  const [version, setVersion] = useState(DEFAULT_SAAS_CMS.landing_version || 'gov');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const override = params.get('landing');
    if (override === 'gov' || override === 'saas') {
      setVersion(override);
      return;
    }
    getSaasCmsConfig().then((res) => {
      const configured = res?.data?.landing_version;
      if (configured === 'gov' || configured === 'saas') {
        setVersion(configured);
      }
    });
  }, [location.search]);

  return version === 'saas' ? <SaasLandingPage /> : <GovLandingPage />;
}
